const LINE = 'cat << EOF | grep "$USER" > out.txt';
const TOKENS = [
  ['WORD', 'cat'],
  ['HEREDOC', '<<'],
  ['WORD', 'EOF'],
  ['PIPE', '|'],
  ['WORD', 'grep'],
  ['WORD', '"$USER"'],
  ['REDIR_OUT', '>'],
  ['WORD', 'out.txt'],
];
const COMMANDS = [
  { argv: ['cat'], redirs: ['<< EOF'] },
  { argv: ['grep', 'husarpka'], redirs: ['> out.txt'] },
];

function Stage({ n, title, note, children }) {
  return (
    <li className="ms-stage">
      <p className="ms-stage__title">
        <span className="ms-stage__n">{n}</span>
        {title}
        {note && <em>{note}</em>}
      </p>
      {children}
    </li>
  );
}

export function PipelineFigure() {
  return (
    <figure className="fig">
      <ol className="ms-stages">
        <Stage n="1" title="Girdi" note="readline">
          <pre className="ms-line"><code>{LINE}</code></pre>
        </Stage>
        <Stage n="2" title="Lexer" note="8 token · tırnaklar henüz duruyor">
          <ul className="ms-tokens">
            {TOKENS.map(([type, value], i) => (
              <li key={i} className={type === 'WORD' ? '' : 'ms-token--op'}>
                <code>{value}</code>
                <span>{type}</span>
              </li>
            ))}
          </ul>
        </Stage>
        <Stage n="3" title="Parser ve genişletme" note={'"$USER" → husarpka, tırnaklar kalkar'}>
          <div className="ms-cmds">
            {COMMANDS.map((c, i) => (
              <div className="ms-cmd" key={i}>
                <span className="ms-cmd__label">Komut {i + 1}</span>
                <p>
                  <span>argv</span>
                  {c.argv.map((a) => <code key={a}>{a}</code>)}
                </p>
                <p>
                  <span>yönlendirme</span>
                  {c.redirs.map((r) => <code key={r}>{r}</code>)}
                </p>
              </div>
            ))}
          </div>
        </Stage>
        <Stage n="4" title="Çalıştırma" note="heredoc önce okunur, sonra pipe() + fork() + dup2() + execve()">
          <div className="ms-flow">
            <span className="ms-flow__io">heredoc metni</span>
            <span className="ms-flow__pipe">pipe</span>
            <span className="ms-flow__proc">cat<em>çocuk süreç 1</em></span>
            <span className="ms-flow__pipe">pipe</span>
            <span className="ms-flow__proc">grep husarpka<em>çocuk süreç 2</em></span>
            <span className="ms-flow__pipe">&gt;</span>
            <span className="ms-flow__io">out.txt</span>
          </div>
        </Stage>
      </ol>
      <figcaption>
        Kartlardaki örnek komutun her aşamada aldığı hâl. 2. ve 3. adımdaki token’lar ve komutlar, projenin kendi lexer
        ve parser fonksiyonlarının gerçek çıktısı. Kabuk iki çocuk süreç açıyor ve beklerken sinyalleri yok sayıyor;{' '}
        <code>$?</code>, son komutun çıkış kodundan alınıyor.
      </figcaption>
    </figure>
  );
}

const PROMPT = 'MiniShell->>>';
const FEATURES = [
  {
    title: 'Tırnaklar ve değişkenler',
    note: 'çift tırnak $’ı açar, tek tırnak olduğu gibi bırakır',
    lines: [['cmd', 'echo "$USER" \'$USER\''], ['out', 'husarpka $USER']],
  },
  {
    title: 'Kelime bölme',
    note: 'tırnaksız değer boşluklarından bölünür',
    lines: [['cmd', 'export A="x   y"'], ['cmd', 'echo $A'], ['out', 'x y'], ['cmd', 'echo "$A"'], ['out', 'x   y']],
  },
  {
    title: 'Yönlendirmeler',
    note: '<, >, >> ve <<',
    lines: [['cmd', 'echo selam > a.txt'], ['cmd', 'echo dunya >> a.txt'], ['cmd', 'cat < a.txt'], ['out', 'selam'], ['out', 'dunya']],
  },
  {
    title: 'Boru hatları',
    note: 'her komut ayrı bir süreçte',
    lines: [['cmd', "echo elma armut kiraz | tr ' ' '\\n' | grep r | wc -l"], ['out', '2']],
  },
  {
    title: 'Heredoc',
    note: 'tırnaklı sınırda genişletme yok',
    lines: [
      ['cmd', 'cat << EOF'], ['in', 'merhaba $USER'], ['in', 'EOF'], ['out', 'merhaba husarpka'],
      ['cmd', "cat << 'EOF'"], ['in', 'merhaba $USER'], ['in', 'EOF'], ['out', 'merhaba $USER'],
    ],
  },
  {
    title: 'Yerleşik komutlar',
    note: 'echo · cd · pwd · export · unset · env · exit',
    lines: [['cmd', 'cd /usr/bin'], ['cmd', 'cd ..'], ['cmd', 'pwd'], ['out', '/usr']],
  },
];

const CONTEXTS = ['Komut isteminde', 'Komut çalışırken', 'Heredoc okunurken'];
const SIGNALS = [
  ['Ctrl-C', 'Yeni satır, $? = 130', 'Komut sonlanır, $? = 130', 'Heredoc iptal, komut çalışmaz'],
  ['Ctrl-\\', 'Yok sayılır', 'Quit (core dumped), $? = 131', 'Yok sayılır'],
  ['Ctrl-D', '“exit” yazıp çıkar', 'Programa dosya sonu gider', 'Uyarıyla heredoc biter'],
];

function Terminal({ lines }) {
  return (
    <pre className="ft-term">
      {lines.map(([kind, text], i) => (
        <span key={i} className={`ft-line ft-line--${kind}`}>
          {kind === 'cmd' && <span className="ft-prompt">{PROMPT} </span>}
          {kind === 'in' && <span className="ft-prompt">&gt; </span>}
          {text}
          {'\n'}
        </span>
      ))}
    </pre>
  );
}

export function FeaturesFigure() {
  return (
    <figure className="fig">
      <div className="ft-grid">
        {FEATURES.map((f) => (
          <div className="ft-card" key={f.title}>
            <p className="ft-card__title">
              {f.title}
              <span>{f.note}</span>
            </p>
            <Terminal lines={f.lines} />
          </div>
        ))}
      </div>
      <div className="ft-signals">
        <p className="ft-card__title">
          Sinyaller
          <span>aynı tuş, bağlama göre farklı davranış</span>
        </p>
        <table className="ft-sigtable">
          <thead>
            <tr>
              <th scope="col">Tuş</th>
              {CONTEXTS.map((c) => <th scope="col" key={c}>{c}</th>)}
            </tr>
          </thead>
          <tbody>
            {SIGNALS.map(([key, ...cells]) => (
              <tr key={key}>
                <th scope="row"><kbd>{key}</kbd></th>
                {cells.map((c, i) => <td key={i} data-label={CONTEXTS[i]}>{c}</td>)}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <figcaption>
        Kutulardaki komutlar Minishell’de çalıştırıldı; çıktılar programın kendi çıktısı, komut istemi de programdaki
        hâliyle. Sinyal tablosu kabuğun üç bağlamda kurduğu sinyal işleyicilerinden çıkarıldı.
      </figcaption>
    </figure>
  );
}
