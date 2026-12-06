// Trust promises (pay on delivery, "don't like it, don't pay", exchange),
// founder video, pickup point and the WhatsApp question button.
// Admins can still override any of these from Store settings → Languages & text.
type Dict = Record<string, string>;

const en: Dict = {
  'rec.forYou': 'Picked for you',
  'rec.forYouSub': 'Based on what you looked at. Kept on this phone only.',
  'trust.promise': 'Our promise',
  'trust.cod': 'Pay on delivery in {area}',
  'trust.codHint': 'Check the item at your door, then pay cash or Mobile Money.',
  'trust.guarantee': 'Don’t like it, don’t pay',
  'trust.guaranteeHint': 'Try it on when it arrives. Not happy? Hand it back to the rider and pay nothing.',
  'trust.exchange': '{n}-day exchange',
  'trust.exchangeHint': 'Wrong size or colour? Exchange it within {n} days, unworn and with its tags.',
  'trust.founder': 'Meet the founder',
  'trust.founderWatch': 'Watch who is behind {store}',
  'trust.pickup': 'Pickup point',
  'trust.findUs': 'Find us',
  'wa.ask': 'Ask on WhatsApp',
  'wa.question': 'Hello, I have a question about: {name} - {price}',
};

const fr: Dict = {
  'rec.forYou': 'S\u00e9lectionn\u00e9 pour vous',
  'rec.forYouSub': 'D\u2019apr\u00e8s ce que vous avez regard\u00e9. Gard\u00e9 uniquement sur ce t\u00e9l\u00e9phone.',
  'trust.promise': 'Notre promesse',
  'trust.cod': 'Paiement à la livraison à {area}',
  'trust.codHint': 'Vérifiez l’article à votre porte, puis payez en espèces ou par Mobile Money.',
  'trust.guarantee': 'Pas convaincu ? Ne payez pas',
  'trust.guaranteeHint': 'Essayez-le à la livraison. Pas satisfait ? Rendez-le au livreur et ne payez rien.',
  'trust.exchange': 'Échange sous {n} jours',
  'trust.exchangeHint': 'Mauvaise taille ou couleur ? Échangez-le sous {n} jours, non porté et avec ses étiquettes.',
  'trust.founder': 'Rencontrez le fondateur',
  'trust.founderWatch': 'Découvrez qui est derrière {store}',
  'trust.pickup': 'Point de retrait',
  'trust.findUs': 'Nous trouver',
  'wa.ask': 'Poser une question sur WhatsApp',
  'wa.question': 'Bonjour, j’ai une question sur : {name} - {price}',
};

const ar: Dict = {
  'rec.forYou': '\u0627\u062e\u062a\u0631\u0646\u0627 \u0644\u0643',
  'rec.forYouSub': '\u062d\u0633\u0628 \u0645\u0627 \u0634\u0627\u0647\u062f\u062a\u0647. \u064a\u064f\u062d\u0641\u0638 \u0639\u0644\u0649 \u0647\u0630\u0627 \u0627\u0644\u0647\u0627\u062a\u0641 \u0641\u0642\u0637.',
  'trust.promise': 'وعدنا',
  'trust.cod': 'الدفع عند الاستلام في {area}',
  'trust.codHint': 'افحص المنتج عند بابك، ثم ادفع نقداً أو عبر المحفظة المتنقلة.',
  'trust.guarantee': 'لم يعجبك؟ لا تدفع',
  'trust.guaranteeHint': 'جرّبه عند وصوله. إن لم يعجبك أعده للمندوب دون أن تدفع شيئاً.',
  'trust.exchange': 'استبدال خلال {n} أيام',
  'trust.exchangeHint': 'المقاس أو اللون غير مناسب؟ استبدله خلال {n} أيام دون استعمال ومع بطاقاته.',
  'trust.founder': 'تعرّف على المؤسس',
  'trust.founderWatch': 'شاهد من يقف وراء {store}',
  'trust.pickup': 'نقطة الاستلام',
  'trust.findUs': 'تجدنا هنا',
  'wa.ask': 'اسأل عبر واتساب',
  'wa.question': 'مرحباً، لدي سؤال عن: {name} - {price}',
};

const rw: Dict = {
  'rec.forYou': 'Twaguhitiyemo',
  'rec.forYouSub': 'Bishingiye ku byo warebye. Bibikwa kuri iyi telefoni gusa.',
  'trust.promise': 'Isezerano ryacu',
  'trust.cod': 'Wishyura ubigejejweho i {area}',
  'trust.codHint': 'Banza urebe igicuruzwa ku muryango, hanyuma wishyure mu ntoki cyangwa kuri MoMo.',
  'trust.guarantee': 'Utabikunze, ntiwishyura',
  'trust.guaranteeHint': 'Bigerageze bikigera. Niba utabikunze, bisubize uwabikuzaniye ntacyo wishyuye.',
  'trust.exchange': 'Guhindura mu minsi {n}',
  'trust.exchangeHint': 'Ingano cyangwa ibara bitari byo? Bihindure mu minsi {n}, bitarambawe kandi bifite ikirango.',
  'trust.founder': 'Menya uwashinze iduka',
  'trust.founderWatch': 'Reba uri inyuma ya {store}',
  'trust.pickup': 'Aho wafatira ibyo waguze',
  'trust.findUs': 'Aho dukorera',
  'wa.ask': 'Baza kuri WhatsApp',
  'wa.question': 'Muraho, mfite ikibazo kuri: {name} - {price}',
};

export const TRUST: Record<'en' | 'fr' | 'ar' | 'rw', Dict> = { en, fr, ar, rw };
