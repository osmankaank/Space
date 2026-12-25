// Claude'a az harcayarak danışır (Claude CLI; yalnız okur, dosya değiştirmez, komut çalıştırmaz).
//   node tools/danis.mjs plan "yapılacak iş ya da soru"   işe başlamadan: karar ve kısa plan
//   node tools/danis.mjs incele ["ne yapıldı"]            main'e göre bütün değişikliği inceler
//   node tools/danis.mjs devam "ek soru"                  son danışmayı sürdürür
// MODEL (opus) ve EFOR (medium) ortam değişkeniyle değişir. Uzun metin borudan da verilebilir.
// Eklentisiz açılır (--safe-mode): açılış yükü 52 bin token yerine 7 bin.
import { spawnSync } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const KOK = fileURLToPath(new URL('..', import.meta.url)), OTURUM = `${KOK}/data/danisma.txt`, FARK_SINIR = 200_000;
const [is, ...soz] = process.argv.slice(2), boru = process.stdin.isTTY || soz.length ? '' : readFileSync(0, 'utf8'), soru = [soz.join(' '), boru].filter(Boolean).join('\n\n').trim();
const cik = (m) => { console.error(m); process.exit(1); };
if (!['plan', 'incele', 'devam'].includes(is) || (is !== 'incele' && !soru)) cik('Kullanım: node tools/danis.mjs plan|incele|devam "soru"');

const git = (...a) => spawnSync('git', a, { cwd: KOK, encoding: 'utf8', maxBuffer: 1 << 28 }).stdout.trim();
let istem = soru;
if (is === 'plan') istem = `Danışman olarak karar ver, uygulamayı başka bir model yapacak. Yalnız gereken dosyaları oku.
Yaz: 1) Karar ve tek cümle nedeni. 2) Dokunulacak dosya ve işlevler, sırayla; yanlış yapılması kolay yerlerde tam değer ya da kısa kod. 3) Neyin bozulabileceği.
4) Bittiğini gösteren denetim. En çok 400 kelime, seçenek listesi yok.\n\nİş: ${soru}`;
if (is === 'incele') {
    const yeni = git('ls-files', '-o', '--exclude-standard'), fark = git('diff', git('merge-base', 'main', 'HEAD'), '--', '.', ':!package-lock.json', ':!server/package-lock.json');
    if (!fark && !yeni) cik('main ile aynı: incelenecek değişiklik yok.');
    if (fark.length > FARK_SINIR) cik(`Fark ${Math.round(fark.length / 1000)} bin harf, sınır ${FARK_SINIR / 1000} bin. İşi küçük dallara böl.`);
    istem = `Başka bir modelin yaptığı değişikliği incele. Gerçekten hata olabilecek yerde çevresindeki kodu oku. Yalnız oyuncunun ya da kodun göreceği gerçek sorunları yaz, önem sırasıyla:
dosya:satır, ne olur, nasıl düzelir. Zevk ve biçim yazma. Sorun yoksa "BİRLEŞTİR" de. En çok 400 kelime.\n\nYapılan iş: ${soru || git('log', 'main..HEAD', '--format=%s')}\n\nGit'e eklenmemiş dosyalar: ${yeni || 'yok'}\n\n${fark}`;
}

let oturum = is === 'devam' && existsSync(OTURUM) ? readFileSync(OTURUM, 'utf8') : '';
if (is === 'devam' && !oturum) cik('Sürdürülecek danışma yok, önce plan ya da incele.');
const yeniOturum = !oturum;
oturum ||= randomUUID();
const r = spawnSync('claude', ['-p', '--safe-mode', '--tools', 'Read,Grep,Glob', '--model', process.env.MODEL || 'opus', '--effort', process.env.EFOR || 'medium', '--output-format', 'json',
    ...(yeniOturum ? ['--session-id', oturum, '--append-system-prompt-file', 'AGENTS.md'] : ['--resume', oturum])], { cwd: KOK, input: istem, encoding: 'utf8', shell: true, maxBuffer: 1 << 28 });
let c;
try { c = JSON.parse(r.stdout); } catch { cik(`Claude cevap vermedi:\n${r.stdout}${r.stderr}`); }
if (c.is_error) cik(`Claude hata verdi: ${c.result}`);
mkdirSync(`${KOK}/data`, { recursive: true });
writeFileSync(OTURUM, oturum);
const u = c.usage, bin = (n) => `${(n / 1000).toFixed(1)} bin`;
console.log(`${c.result}\n\n[${Object.keys(c.modelUsage).join(', ')} · okunan ${bin(u.input_tokens + u.cache_creation_input_tokens + u.cache_read_input_tokens)} (${bin(u.cache_read_input_tokens)} önbellekten) · yazılan ${bin(u.output_tokens)} token]`);
