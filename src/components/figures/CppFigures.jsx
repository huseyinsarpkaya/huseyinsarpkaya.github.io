const MODULES = [
  {
    n: '00', topic: 'Sınıflar ve iostream', classes: 'PhoneBook, Contact', lines: 488,
    ex: [
      ['ex00', 'megaphone', 'Argümanları büyük harfe çevirip yazdırıyor; argüman yoksa sabit bir uyarı basıyor.'],
      ['ex01', 'PhoneBook', 'En fazla 8 kişilik rehber; dolunca en eski kaydın üzerine yazıyor, kayıtları 10 karakterlik sütunlarla listeliyor.'],
    ],
  },
  {
    n: '01', topic: 'Bellek, referanslar, dosya akışları', classes: 'Zombie, Weapon, Harl', lines: 733,
    ex: [
      ['ex00', 'Zombie', 'Aynı sınıftan nesneyi yığında (randomChump) ve heap’te (newZombie) oluşturup ömürlerini karşılaştırıyor.'],
      ['ex01', 'zombieHorde', 'N zombiyi tek bir new[] ile ayırıp tek bir delete[] ile siliyor.'],
      ['ex02', 'brain', 'Bir string’in adresini ve değerini işaretçi ve referans üzerinden yazdırıyor; üçü de aynı.'],
      ['ex03', 'Weapon', 'HumanA silahını referansla tutuyor (her zaman silahlı), HumanB işaretçiyle (sonradan alabiliyor).'],
      ['ex04', 'replace', 'Bir dosyadaki her s1’i s2 ile değiştirip <dosya>.replace olarak yazıyor; std::string::replace kullanmadan.'],
      ['ex05', 'Harl', 'DEBUG, INFO, WARNING ve ERROR seviyelerini if zinciri yerine üye fonksiyon işaretçisi tablosuyla seçiyor.'],
    ],
  },
  {
    n: '02', topic: 'Orthodox Canonical Form, operatörler', classes: 'Fixed', lines: 719,
    ex: [
      ['ex00', 'Fixed', 'Varsayılan kurucu, kopya kurucu, atama operatörü ve yıkıcıyla sabit noktalı sayı sınıfının iskeleti.'],
      ['ex01', 'Fixed', 'int ve float’tan oluşturma, toInt / toFloat ve << operatörüyle yazdırma.'],
      ['ex02', 'Fixed', 'Altı karşılaştırma, dört işlem, önek ve sonek ++ / -- operatörleri; static min ve max.'],
    ],
  },
  {
    n: '03', topic: 'Kalıtım', classes: 'ClapTrap → ScavTrap, FragTrap', lines: 898,
    ex: [
      ['ex00', 'ClapTrap', 'Can, enerji ve saldırı puanı olan bir sınıf: attack, takeDamage ve beRepaired.'],
      ['ex01', 'ScavTrap', 'ClapTrap’ten türüyor; kendi değerleri, kendi attack’i ve guardGate yeteneği.'],
      ['ex02', 'FragTrap', 'İkinci türeyen sınıf; kendi değerleri ve highFivesGuys yeteneği.'],
    ],
  },
  {
    n: '04', topic: 'Polimorfizm, soyut sınıflar, derin kopya', classes: 'Animal → Dog, Cat · Brain', lines: 1648,
    ex: [
      ['ex00', 'Animal', 'Animal işaretçisiyle tutulan Dog ve Cat doğru sesi çıkarıyor; virtual olmayan WrongAnimal’la farkı gösteriyor.'],
      ['ex01', 'Brain', 'Dog ve Cat 100 fikirlik bir Brain’i new ile tutuyor; kopyalar derin, yarısı Dog yarısı Cat olan dizi temiz siliniyor.'],
      ['ex02', 'Animal', 'Animal saf sanal makeSound() ile soyut sınıf; artık doğrudan oluşturulamıyor.'],
    ],
  },
  {
    n: '05', topic: 'İstisnalar', classes: 'Bureaucrat, AForm, Intern', lines: 1502,
    ex: [
      ['ex00', 'Bureaucrat', 'Derecesi 1–150 arasında olan memur; dışına çıkarsa GradeTooHigh / GradeTooLow istisnası.'],
      ['ex01', 'Form', 'İmza ve çalıştırma derecesi olan form; derecesi yetmeyen memur imzalayamıyor.'],
      ['ex02', 'AForm', 'Soyut AForm’dan üç form: dosyaya ASCII ağaç yazan Shrubbery, %50 başarılı Robotomy ve Presidential pardon.'],
      ['ex03', 'Intern', 'Form adını üye fonksiyon işaretçisi tablosunda arayıp doğru formu oluşturuyor.'],
    ],
  },
  {
    n: '06', topic: 'C++ cast türleri', classes: 'ScalarConverter, Serializer', lines: 502,
    ex: [
      ['ex00', 'converter', 'Bir char, int, float ya da double değişmezini tanıyıp dört türe çeviriyor; nan, inf ve taşmalar dahil.'],
      ['ex01', 'Serializer', 'Bir işaretçiyi reinterpret_cast ile uintptr_t’ye çevirip geri alıyor; adres değişmiyor.'],
      ['ex02', 'identify', 'Rastgele oluşturulan A, B ya da C’nin gerçek türünü dynamic_cast ile hem işaretçiden hem referanstan buluyor.'],
    ],
  },
  {
    n: '07', topic: 'Template’ler', classes: 'swap / min / max, iter, Array<T>', lines: 268,
    ex: [
      ['ex00', 'whatever', 'Herhangi bir türle çalışan swap, min ve max fonksiyon template’leri.'],
      ['ex01', 'iter', 'Bir dizinin her elemanına verilen fonksiyonu uygulayan template; dizinin ve fonksiyonun türü template parametresi.'],
      ['ex02', 'Array<T>', 'new[] ile bellek ayıran, derin kopyalanan, sınır dışı erişimde std::out_of_range fırlatan sınıf template’i.'],
    ],
  },
  {
    n: '08', topic: 'STL container ve algoritmalar', classes: 'easyfind, Span, MutantStack', lines: 433,
    ex: [
      ['ex00', 'easyfind', 'Herhangi bir int container’ında std::find ile değer arıyor; bulamazsa istisna.'],
      ['ex01', 'Span', 'En kısa ve en uzun aralığı buluyor; iterator aralığıyla toplu ekleme, 20.000 sayıyla test.'],
      ['ex02', 'MutantStack', 'std::stack’ten türeyip alttaki container’ın iterator’larını açıyor; std::list ile aynı çıktı.'],
    ],
  },
  {
    n: '09', topic: 'STL ile gerçek problemler', classes: 'BitcoinExchange, RPN, PmergeMe', lines: 789,
    ex: [
      ['ex00', 'btc', 'CSV veritabanını std::map’e yükleyip girdideki her tarih için Bitcoin değerini hesaplıyor.'],
      ['ex01', 'RPN', 'Ters Polonya gösterimindeki ifadeyi std::stack ile değerlendiriyor.'],
      ['ex02', 'PmergeMe', 'Ford-Johnson (merge-insertion) sıralamasını std::vector ve std::deque ile ayrı ayrı uygulayıp süreleri karşılaştırıyor.'],
    ],
  },
];
const MAX_LINES = Math.max(...MODULES.map((m) => m.lines));
const TOTAL_EX = MODULES.reduce((n, m) => n + m.ex.length, 0);
const fmt = (n) => n.toLocaleString('tr-TR');

export function ModulesFigure() {
  return (
    <figure className="fig">
      <div className="cm-head" aria-hidden="true">
        <span>Modül</span>
        <span>Konu ve sınıflar</span>
        <span className="cm-head__ex">Alıştırma</span>
        <span>Satır</span>
      </div>
      <div className="cm-list">
        {MODULES.map((m) => (
          <details className="cm-mod" key={m.n}>
            <summary>
              <span className="cm-n">{m.n}</span>
              <span className="cm-main">
                <span className="cm-topic">{m.topic}</span>
                <code className="cm-classes">{m.classes}</code>
              </span>
              <span className="cm-ex">
                {m.ex.length}
                <span className="sr-only"> alıştırma</span>
              </span>
              <span className="cm-lines">
                <span className="cm-bar" aria-hidden="true">
                  <span style={{ width: `${(m.lines / MAX_LINES) * 100}%` }} />
                </span>
                <span className="cm-value">
                  {fmt(m.lines)}
                  <span className="sr-only"> satır</span>
                </span>
              </span>
            </summary>
            <ol className="cm-exlist">
              {m.ex.map(([dir, name, text]) => (
                <li key={dir}>
                  <code className="cm-exlist__dir">{dir}</code>
                  <span>
                    <code className="cm-exlist__name">{name}</code> {text}
                  </span>
                </li>
              ))}
            </ol>
          </details>
        ))}
      </div>
      <figcaption>
        On modül, {TOTAL_EX} alıştırma ve yaklaşık 8.000 satır C++98; bir modülün alıştırmalarını görmek için satırına
        tıkla. Satır sayısı her modülün .cpp ve .hpp dosyalarının toplamı. En büyük iki modül (04 ve 05), her sınıfın
        kurucu, kopya kurucu, atama operatörü ve yıkıcısıyla birlikte yazıldığı sınıf hiyerarşileri. Alıştırmaların
        hepsi -Wall -Wextra -Werror -std=c++98 ile uyarısız derleniyor ve Valgrind’de bellek sızıntısı yok.
      </figcaption>
    </figure>
  );
}

const RAW = 2586;
const BITS = RAW.toString(2).padStart(16, '0');

function FixedPanel() {
  return (
    <div className="cm-panel">
      <div className="cm-panel__title">
        Sabit noktalı sayı
        <span>02 · Fixed</span>
      </div>
      <div className="cm-bits">
        <span className="cm-bits__group">
          <code>{BITS.slice(0, 8)}</code>
          <em>tam: 10</em>
        </span>
        <span className="cm-bits__dot">.</span>
        <span className="cm-bits__group cm-bits__group--frac">
          <code>{BITS.slice(8)}</code>
          <em>kesir: 26/256</em>
        </span>
      </div>
      <ol className="cm-steps">
        <li><code>Fixed(5.05f)</code> 5,05 × 256 = 1.292,8 → <b>1.293</b></li>
        <li><code>* Fixed(2)</code> (1.293 × 512) / 256 → <b>2.586</b></li>
        <li><code>toFloat()</code> 2.586 / 256 → <b>10,1016</b></li>
      </ol>
      <div className="cm-panel__note">Değer bir int’te tutuluyor; en küçük adım 1 / 256 = 0,00390625.</div>
    </div>
  );
}

const FORMS = [
  ['ShrubberyCreationForm', 145, 137],
  ['RobotomyRequestForm', 72, 45],
  ['PresidentialPardonForm', 25, 5],
];

function FormsPanel() {
  return (
    <div className="cm-panel">
      <div className="cm-panel__title">
        Sınıf hiyerarşisi
        <span>05 · Bureaucrat</span>
      </div>
      <div className="cm-tree">
        <div className="cm-node cm-node--abstract">
          <code>AForm</code>
          <em>soyut · execute() = 0</em>
        </div>
        <ul className="cm-tree__children">
          {FORMS.map(([name, sign, exec]) => (
            <li key={name} className="cm-node">
              <code>{name}</code>
              <em>imza {sign} · çalıştırma {exec}</em>
            </li>
          ))}
        </ul>
      </div>
      <ul className="cm-facts">
        <li><code>Bureaucrat</code> derecesi 1–150 dışına çıkarsa istisna fırlatıyor</li>
        <li><code>Intern::makeForm</code> form adını üye fonksiyon işaretçisi tablosunda arıyor</li>
      </ul>
    </div>
  );
}

const RPN = [
  ['8', [8]], ['9', [8, 9]], ['*', [72]], ['9', [72, 9]], ['-', [63]], ['9', [63, 9]], ['-', [54]],
  ['9', [54, 9]], ['-', [45]], ['4', [45, 4]], ['-', [41]], ['1', [41, 1]], ['+', [42]],
];

function RpnPanel() {
  return (
    <div className="cm-panel cm-panel--wide">
      <div className="cm-panel__title">
        Yığınla hesap makinesi
        <span>09 · RPN · ./RPN &quot;8 9 * 9 - 9 - 9 - 4 - 1 +&quot; → 42</span>
      </div>
      <ol className="cm-rpn" aria-label="Her token'dan sonra yığının durumu; sonuç 42">
        {RPN.map(([tok, stack], i) => (
          <li key={i} className={/\d/.test(tok) ? '' : 'cm-rpn--op'}>
            <span className="cm-rpn__stack">
              {stack.map((v, j) => (
                <span key={j} className={i === RPN.length - 1 ? 'cm-rpn__result' : undefined}>{v}</span>
              ))}
            </span>
            <code>{tok}</code>
          </li>
        ))}
      </ol>
      <div className="cm-panel__note">
        Sayı yığına itiliyor; işleç üstteki iki sayıyı alıp sonucu geri itiyor. Sonunda yığında tek sayı kalmazsa
        ya da sıfıra bölme olursa hata.
      </div>
    </div>
  );
}

export function CloseupsFigure() {
  return (
    <figure className="fig">
      <div className="cm-panels">
        <FixedPanel />
        <FormsPanel />
        <RpnPanel />
      </div>
      <figcaption>
        Seriden üç alıştırma: sayıların bellekte nasıl tutulduğu (02), kalıtım ve soyut sınıflarla kurulan bir
        hiyerarşi (05) ve STL container’ıyla çözülen bir problem (09). Değerler programların kendi çıktısından.
      </figcaption>
    </figure>
  );
}
