import { useEffect, useState } from 'react';

let cache = null;
let pending = null;

function load() {
  if (!pending) {
    pending = fetch('/github-data.json')
      .then((res) => (res.ok ? res.json() : null))
      .catch(() => null)
      .then((data) => (cache = data));
  }
  return pending;
}

export function useGithubData() {
  const [data, setData] = useState(cache);
  useEffect(() => {
    if (!cache) load().then(setData);
  }, []);
  return data;
}

const months = ['Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran', 'Temmuz', 'Ağustos', 'Eylül', 'Ekim', 'Kasım', 'Aralık'];

export function formatMonth(iso) {
  if (!iso) return '';
  const d = new Date(iso);
  return `${months[d.getMonth()]} ${d.getFullYear()}`;
}
