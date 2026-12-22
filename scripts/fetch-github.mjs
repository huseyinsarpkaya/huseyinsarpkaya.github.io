import { writeFile } from 'node:fs/promises';

const USER = 'huseyinsarpkaya';
const OUT = new URL('../public/github-data.json', import.meta.url);
const headers = {
  Accept: 'application/vnd.github+json',
  'User-Agent': `${USER}-portfolio`,
  ...(process.env.GITHUB_TOKEN && { Authorization: `Bearer ${process.env.GITHUB_TOKEN}` }),
};

async function gh(path) {
  const res = await fetch(`https://api.github.com${path}`, { headers });
  if (!res.ok) throw new Error(`${path}: ${res.status} ${res.statusText}`);
  return res;
}

async function commitCount(repo) {
  const res = await gh(`/repos/${USER}/${repo}/commits?per_page=1`);
  const last = res.headers.get('link')?.match(/[?&]page=(\d+)>; rel="last"/);
  if (last) return Number(last[1]);
  return (await res.json()).length;
}

async function fileCount(repo, branch) {
  const tree = await (await gh(`/repos/${USER}/${repo}/git/trees/${branch}?recursive=1`)).json();
  return tree.tree.filter((n) => n.type === 'blob').length;
}

const user = await (await gh(`/users/${USER}`)).json();
const repos = await (await gh(`/users/${USER}/repos?per_page=100&type=owner`)).json();

const data = {
  generatedAt: new Date().toISOString(),
  user: {
    login: user.login,
    name: user.name,
    avatarUrl: user.avatar_url,
    htmlUrl: user.html_url,
    followers: user.followers,
    publicRepos: user.public_repos,
    createdAt: user.created_at,
  },
  repos: {},
};

for (const r of repos.filter((r) => !r.fork)) {
  const [languages, commits, files] = await Promise.all([
    gh(`/repos/${USER}/${r.name}/languages`).then((res) => res.json()),
    commitCount(r.name),
    fileCount(r.name, r.default_branch),
  ]);
  data.repos[r.name] = {
    htmlUrl: r.html_url,
    language: r.language,
    languages,
    stars: r.stargazers_count,
    forks: r.forks_count,
    createdAt: r.created_at,
    pushedAt: r.pushed_at,
    commits,
    files,
  };
  console.log(`✓ ${r.name}`);
}

await writeFile(OUT, JSON.stringify(data, null, 2) + '\n');
console.log(`${Object.keys(data.repos).length} repo yazıldı → public/github-data.json`);
