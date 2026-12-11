export type PhilosopherEra = 'Ancient' | 'Medieval' | 'Modern';

export type BustArchetype =
  | 'marx'
  | 'adam_smith'
  | 'bentham'
  | 'socrates'
  | 'plato'
  | 'aristotle'
  | 'descartes'
  | 'spinoza'
  | 'kant'
  | 'nietzsche'
  | 'russell'
  | 'aquinas'
  | 'voltaire'
  | 'rousseau'
  | 'darwin'
  | 'mill';

export type DoodleProp = 'book' | 'quill' | 'glasses' | 'laurel' | 'sun' | 'scroll';

export interface PhilosopherFigure {
  id: number;
  name: string;
  era: PhilosopherEra;
  archetype: BustArchetype;
  prop: DoodleProp;
  cue: string;
}

const RAW_PHILOSOPHERS: Array<[string, PhilosopherEra, BustArchetype, DoodleProp, string]> = [
  // Book I — Ancient Philosophy (35)
  ['Thales of Miletus', 'Ancient', 'socrates', 'scroll', 'Gulungan papirus & kosmos awal'],
  ['Anaximander', 'Ancient', 'plato', 'sun', 'Peta kosmos & apeiron'],
  ['Anaximenes', 'Ancient', 'aristotle', 'scroll', 'Filsafat alam Miletos'],
  ['Pythagoras', 'Ancient', 'plato', 'laurel', 'Harmoni angka & kecapi'],
  ['Heraclitus', 'Ancient', 'socrates', 'sun', 'Panta rhei — segala sesuatu mengalir'],
  ['Parmenides', 'Ancient', 'plato', 'scroll', 'Kesatuan wujud (The One)'],
  ['Zeno of Elea', 'Ancient', 'aristotle', 'scroll', 'Paradoks gerak & logika'],
  ['Empedocles', 'Ancient', 'socrates', 'laurel', 'Empat elemen klasik'],
  ['Anaxagoras', 'Ancient', 'aristotle', 'sun', 'Nous & astronomi Athena'],
  ['Leucippus', 'Ancient', 'socrates', 'scroll', 'Perintis atomisme Yunani'],
  ['Democritus', 'Ancient', 'socrates', 'sun', 'The Laughing Philosopher'],
  ['Protagoras', 'Ancient', 'aristotle', 'scroll', 'Retorika & humanisme Sofis'],
  ['Gorgias', 'Ancient', 'plato', 'quill', 'Seni persuasi klasik'],
  ['Socrates', 'Ancient', 'socrates', 'laurel', 'Metode dialektika & pertanyaan kritis'],
  ['Plato', 'Ancient', 'plato', 'book', 'Akademi Athena & The Republic'],
  ['Aristotle', 'Ancient', 'aristotle', 'book', 'Lyceum & Nicomachean Ethics'],
  ['Diogenes of Sinope', 'Ancient', 'socrates', 'sun', 'Lentera kejujuran Sinis'],
  ['Antisthenes', 'Ancient', 'plato', 'scroll', 'Etika kesederhanaan'],
  ['Pyrrho of Elis', 'Ancient', 'aristotle', 'laurel', 'Ketenangan batin Skeptisisme'],
  ['Timon of Phlius', 'Ancient', 'socrates', 'quill', 'Pena satire filsafat'],
  ['Arcesilaus', 'Ancient', 'plato', 'scroll', 'Akademi Pertengahan'],
  ['Carneades', 'Ancient', 'aristotle', 'scroll', 'Probabilitas & argumen'],
  ['Epicurus', 'Ancient', 'plato', 'laurel', 'Taman persahabatan & ataraxia'],
  ['Lucretius', 'Ancient', 'aristotle', 'scroll', 'De Rerum Natura'],
  ['Zeno of Citium', 'Ancient', 'socrates', 'laurel', 'Pendiri Stoa Poikile'],
  ['Cleanthes', 'Ancient', 'plato', 'sun', 'Himne Stoa untuk nalar'],
  ['Chrysippus', 'Ancient', 'aristotle', 'book', 'Logika proposisional Stoa'],
  ['Panaetius', 'Ancient', 'aristotle', 'scroll', 'Stoa Pertengahan'],
  ['Posidonius', 'Ancient', 'plato', 'sun', 'Polimatik Stoa & geografi'],
  ['Seneca the Younger', 'Ancient', 'aristotle', 'quill', 'Surat-surat etika Romawi'],
  ['Epictetus', 'Ancient', 'socrates', 'book', 'Enchiridion & kendali diri'],
  ['Marcus Aurelius', 'Ancient', 'plato', 'book', 'Meditations sang kaisar filsuf'],
  ['Plotinus', 'Ancient', 'plato', 'sun', 'Enneads & Neoplatonisme'],
  ['Porphyry', 'Ancient', 'aristotle', 'scroll', 'Pohon kategori logika'],
  ['Cicero', 'Ancient', 'aristotle', 'scroll', 'Orator & filsafat kewarganegaraan'],

  // Book II — Catholic & Medieval Philosophy (23)
  ['Philo of Alexandria', 'Medieval', 'aquinas', 'scroll', 'Sintesis Aleksandria'],
  ['Origen', 'Medieval', 'aquinas', 'quill', 'Skriptorium & tafsir awal'],
  ['Saint Ambrose', 'Medieval', 'aquinas', 'book', 'Etika publik Milan'],
  ['Saint Jerome', 'Medieval', 'aquinas', 'quill', 'Penerjemah manuskrip klasik'],
  ['Saint Augustine of Hippo', 'Medieval', 'aquinas', 'book', 'Confessions & City of God'],
  ['Boethius', 'Medieval', 'aquinas', 'book', 'Consolation of Philosophy'],
  ['Pope Gregory the Great', 'Medieval', 'aquinas', 'scroll', 'Tradisi pastoral & literasi'],
  ['Saint Benedict of Nursia', 'Medieval', 'aquinas', 'book', 'Perpustakaan biara Eropa'],
  ['John the Scot (Eriugena)', 'Medieval', 'aquinas', 'quill', 'Periphyseon & nalar'],
  ['Saint Anselm of Canterbury', 'Medieval', 'aquinas', 'book', 'Fides quaerens intellectum'],
  ['Peter Abelard', 'Medieval', 'aquinas', 'book', 'Sic et Non — dialektika Paris'],
  ['Avicenna (Ibn Sina)', 'Medieval', 'aristotle', 'book', 'Metafisika & Canon of Medicine'],
  ['Al-Ghazali', 'Medieval', 'plato', 'sun', 'Refleksi epistemologi & hikmah'],
  ['Averroes (Ibn Rushd)', 'Medieval', 'aristotle', 'book', 'Komentator agung Aristoteles'],
  ['Moses Maimonides', 'Medieval', 'plato', 'scroll', 'Guide for the Perplexed'],
  ['Saint Francis of Assisi', 'Medieval', 'aquinas', 'laurel', 'Harmoni alam & kerendahan hati'],
  ['Saint Albertus Magnus', 'Medieval', 'aquinas', 'laurel', 'Botani & sains skolastik'],
  ['Saint Thomas Aquinas', 'Medieval', 'aquinas', 'book', 'Summa Theologiae'],
  ['Roger Bacon', 'Medieval', 'aquinas', 'glasses', 'Optik & metode empiris awal'],
  ['John Duns Scotus', 'Medieval', 'aquinas', 'quill', 'Doctor Subtilis'],
  ['William of Ockham', 'Medieval', 'aquinas', 'quill', "Ockham's Razor — kesederhanaan logis"],
  ['Marsilius of Padua', 'Medieval', 'aquinas', 'scroll', 'Defensor Pacis'],
  ['John Wycliffe', 'Medieval', 'aquinas', 'book', 'Akses bacaan untuk publik'],

  // Book III — Modern Philosophy (42)
  ['Niccolò Machiavelli', 'Modern', 'descartes', 'quill', 'Realisme politik Renaisans'],
  ['Desiderius Erasmus', 'Modern', 'aquinas', 'book', 'Humanisme & In Praise of Folly'],
  ['Sir Thomas More', 'Modern', 'descartes', 'book', 'Utopia & keadilan sosial'],
  ['Martin Luther', 'Modern', 'aquinas', 'scroll', 'Reformasi & literasi cetak'],
  ['John Calvin', 'Modern', 'descartes', 'book', 'Teologi sistematis Jenewa'],
  ['Nicolaus Copernicus', 'Modern', 'spinoza', 'sun', 'Revolusi heliosentris'],
  ['Johannes Kepler', 'Modern', 'descartes', 'sun', 'Hukum orbit planet'],
  ['Galileo Galilei', 'Modern', 'darwin', 'glasses', 'Teleskop & fisika modern'],
  ['Isaac Newton', 'Modern', 'spinoza', 'sun', 'Principia & optik cahaya'],
  ['Francis Bacon', 'Modern', 'descartes', 'book', 'Novum Organum & metode induktif'],
  ['Thomas Hobbes', 'Modern', 'descartes', 'book', 'Leviathan & kontrak sosial'],
  ['René Descartes', 'Modern', 'descartes', 'quill', 'Cogito, ergo sum'],
  ['Baruch Spinoza', 'Modern', 'spinoza', 'glasses', 'Ethics & pengasah lensa'],
  ['Gottfried Wilhelm Leibniz', 'Modern', 'adam_smith', 'quill', 'Kalkulus & monadologi'],
  ['John Locke', 'Modern', 'spinoza', 'book', 'Empirisme & tabula rasa'],
  ['George Berkeley', 'Modern', 'adam_smith', 'glasses', 'Esse est percipi'],
  ['David Hume', 'Modern', 'adam_smith', 'book', 'Enquiry Concerning Human Understanding'],
  ['Montesquieu', 'Modern', 'voltaire', 'scroll', 'Trias Politica & Spirit of Laws'],
  ['Voltaire', 'Modern', 'voltaire', 'quill', 'Pencerahan & kebebasan berpikir'],
  ['Jean-Jacques Rousseau', 'Modern', 'rousseau', 'laurel', 'The Social Contract'],
  ['Adam Smith', 'Modern', 'adam_smith', 'book', 'The Wealth of Nations & Moral Sentiments'],
  ['Immanuel Kant', 'Modern', 'kant', 'book', 'Critique of Pure Reason'],
  ['Johann Gottlieb Fichte', 'Modern', 'kant', 'quill', 'Idealisme Jerman awal'],
  ['Friedrich Schelling', 'Modern', 'rousseau', 'laurel', 'Filsafat alam & seni'],
  ['Georg Wilhelm Friedrich Hegel', 'Modern', 'kant', 'book', 'Fenomenologi Roh & dialektika'],
  ['Lord Byron', 'Modern', 'rousseau', 'quill', 'Romantisisme sastra Eropa'],
  ['Arthur Schopenhauer', 'Modern', 'bentham', 'glasses', 'The World as Will and Representation'],
  ['Jeremy Bentham', 'Modern', 'bentham', 'book', 'Utilitarianisme & kebahagiaan terbesar'],
  ['Thomas Robert Malthus', 'Modern', 'adam_smith', 'scroll', 'Ekonomi populasi klasik'],
  ['David Ricardo', 'Modern', 'mill', 'scroll', 'Prinsip ekonomi politik'],
  ['James Mill', 'Modern', 'mill', 'quill', 'Radikalisme filosofis Inggris'],
  ['John Stuart Mill', 'Modern', 'mill', 'book', 'On Liberty & kebebasan wacana'],
  ['Karl Marx', 'Modern', 'marx', 'book', 'Das Kapital & kritik ekonomi politik'],
  ['Friedrich Engels', 'Modern', 'marx', 'quill', 'Kolaborator teori sosial modern'],
  ['Friedrich Nietzsche', 'Modern', 'nietzsche', 'quill', 'Thus Spoke Zarathustra'],
  ['Søren Kierkegaard', 'Modern', 'rousseau', 'quill', 'Eksistensialisme & pilihan autentik'],
  ['Charles Darwin', 'Modern', 'darwin', 'laurel', 'On the Origin of Species'],
  ['Henri Bergson', 'Modern', 'mill', 'sun', 'Creative Evolution & waktu batin'],
  ['William James', 'Modern', 'darwin', 'book', 'Pragmatisme & psikologi'],
  ['John Dewey', 'Modern', 'russell', 'glasses', 'Pendidikan demokratis & inkuiri'],
  ['Ludwig Wittgenstein', 'Modern', 'russell', 'book', 'Tractatus & filsafat bahasa'],
  ['Bertrand Russell', 'Modern', 'russell', 'book', 'A History of Western Philosophy'],
];

export const PHILOSOPHERS_100: PhilosopherFigure[] = RAW_PHILOSOPHERS.map(
  ([name, era, archetype, prop, cue], index) => ({
    id: index + 1,
    name,
    era,
    archetype,
    prop,
    cue,
  })
);

export const LOADING_QUOTES: Array<{ text: string; author: string }> = [
  {
    text: 'Pengetahuan tumbuh paling cepat saat buku terus berpindah tangan.',
    author: 'Inspirasi Bertrand Russell',
  },
  {
    text: 'Meminjamkan buku dengan aman membangun kepercayaan komunitas.',
    author: 'Inspirasi Adam Smith',
  },
  {
    text: 'Aturan yang adil menciptakan manfaat terbesar bagi banyak pembaca.',
    author: 'Inspirasi Jeremy Bentham',
  },
  {
    text: 'Dialog ide selalu dimulai dari halaman pertama yang dibuka bersama.',
    author: 'Inspirasi Socrates',
  },
];

export const AUTH_MASTER_PROMPT = `Role: Senior Product Designer (Warm Editorial Library × Quiet Botanical Fintech) & Lead Android Developer (Kotlin + Jetpack Compose / Material 3).

Focus: First-Arrival Onboarding, Login, 3-Step Sign Up & Campus Identity Verification for **PustakaOne** (Campus Book-Sharing Community App for Unsri — WITHOUT using Unsri yellow/blue campus colors).

1. Signature Doodle Background (100 Figures from Bertrand Russell's *A History of Western Philosophy*):
- Render an all-over fine-line editorial ink doodle pattern on Alabaster Paper (#F7F6F2) featuring 100 thinkers from Russell's book — including Karl Marx, Adam Smith, Jeremy Bentham, Socrates, Plato, Aristotle, Descartes, Spinoza, Locke, Hume, Rousseau, Voltaire, Kant, Hegel, Schopenhauer, John Stuart Mill, Nietzsche, Darwin, Wittgenstein, and Bertrand Russell — interwoven with miniature books, quills, spectacles, and olive laurels.
- Keep linework in delicate Deep Forest (#143D2F) with sparse Terracotta (#C2542D) micro-accents at subtle opacity (14–18%) + a soft Alabaster vignette behind the floating white Auth Card so form inputs maintain WCAG AA contrast.

2. First-Arrival Flow & Dual-Role Identity Registration:
- Cold Start: Standalone Apollo Emblem Splash Screen (1.2s) -> Doodle Background + Floating Auth Card.
- Login Mode: Accept Unsri campus email (@student.unsri.ac.id) or personal email + password with visibility toggle and Forgot Password bottom sheet.
- Sign Up 3-Step Progressive Wizard:
  • Step 1 (Peran & Akun): Choose starting role (Peminjam vs Pustakawan), validate Email Kampus Unsri (@student.unsri.ac.id / @unsri.ac.id), Email Asli (personal email), and Password (min 6 chars with strength meter).
  • Step 2 (Identitas Pustakawan): Nama Lengkap, Jurusan & Angkatan, Alamat Domisili.
  • Step 3 (Verifikasi OTP & Komitmen Escrow): 6-digit tabular-nums OTP input with resend countdown + Escrow QRIS & late penalty (-Rp 15.000/hari) acknowledgement.

3. Loading Choreography on Every Stage:
- Splash -> Auth Entrance -> Step Transition Hairline Loader -> Login/OTP Loading Modal with rotating philosopher micro-quotes -> Skeleton Shimmer Catalog on Beranda.`;
