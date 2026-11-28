/* ===== content.js — كل محتوى اللعبة: ألوان، أشكال، أرقام، فاكهة، حيوانات ===== */
window.Content = (function () {
  const COLORS = [
    { id: 'red',    en: 'red',    ar: 'الأحمر',   hex: '#EF4444', dark: '#991B1B' },
    { id: 'blue',   en: 'blue',   ar: 'الأزرق',   hex: '#3B82F6', dark: '#1E3A8A' },
    { id: 'yellow', en: 'yellow', ar: 'الأصفر',   hex: '#FACC15', dark: '#854D0E' },
    { id: 'green',  en: 'green',  ar: 'الأخضر',   hex: '#22C55E', dark: '#14532D' },
    { id: 'orange', en: 'orange', ar: 'البرتقالى', hex: '#F97316', dark: '#7C2D12' },
    { id: 'purple', en: 'purple', ar: 'البنفسجى', hex: '#A855F7', dark: '#4C1D95' },
    { id: 'pink',   en: 'pink',   ar: 'البمبى',   hex: '#F472B6', dark: '#831843' },
    { id: 'brown',  en: 'brown',  ar: 'البنى',    hex: '#A0522D', dark: '#451A03' }
  ];
  // الصغير يبدأ بـ ٤ ألوان، الكبير بالـ ٨
  const COLORS_SMALL = ['red', 'blue', 'yellow', 'green'];

  const SHAPES = [
    { id: 'circle',    en: 'circle',    ar: 'الدايرة' },
    { id: 'square',    en: 'square',    ar: 'المربع' },
    { id: 'triangle',  en: 'triangle',  ar: 'المثلث' },
    { id: 'star',      en: 'star',      ar: 'النجمة' },
    { id: 'heart',     en: 'heart',     ar: 'القلب' },
    { id: 'rectangle', en: 'rectangle', ar: 'المستطيل' },
    { id: 'diamond',   en: 'diamond',   ar: 'المعيّن' },
    { id: 'oval',      en: 'oval',      ar: 'البيضاوى' }
  ];
  const SHAPES_SMALL = ['circle', 'square', 'triangle', 'star'];

  // أشياء من الحياة لكل شكل (المرحلة الخامسة)
  const SHAPE_THINGS = {
    circle: ['⚽', '🍩', '🕒', '🍪'],
    square: ['🎁', '🧇', '🔲'],
    triangle: ['🍕', '⛺', '🔺'],
    star: ['⭐', '🌟'],
    heart: ['❤️', '💖'],
    rectangle: ['🚪', '📱', '📺'],
    diamond: ['💎', '🪁'],
    oval: ['🥚', '🏉']
  };

  const NUMBERS_EN = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten'];
  const NUMBERS_AR = ['صفر', 'واحد', 'اتنين', 'تلاتة', 'أربعة', 'خمسة', 'ستة', 'سبعة', 'تمانية', 'تسعة', 'عشرة'];

  const COUNT_OBJECTS = ['🍎', '⭐', '🐤', '🚗', '🎈', '🐟', '🌸', '🍓', '🦋', '🧸'];

  // الفاكهة والخضار — مع اللون للعبة «لقّط وجمّع»
  const FRUITS = [
    { id: 'apple',      e: '🍎', en: 'apples',      ar: 'التفاح',     color: 'red' },
    { id: 'strawberry', e: '🍓', en: 'strawberries', ar: 'الفراولة',  color: 'red' },
    { id: 'tomato',     e: '🍅', en: 'tomatoes',    ar: 'الطماطم',    color: 'red' },
    { id: 'cherry',     e: '🍒', en: 'cherries',    ar: 'الكريز',     color: 'red' },
    { id: 'banana',     e: '🍌', en: 'bananas',     ar: 'الموز',      color: 'yellow' },
    { id: 'lemon',      e: '🍋', en: 'lemons',      ar: 'اللمون',     color: 'yellow' },
    { id: 'corn',       e: '🌽', en: 'corn',        ar: 'الدرة',      color: 'yellow' },
    { id: 'orange',     e: '🍊', en: 'oranges',     ar: 'البرتقان',   color: 'orange' },
    { id: 'carrot',     e: '🥕', en: 'carrots',     ar: 'الجزر',      color: 'orange' },
    { id: 'pear',       e: '🍐', en: 'pears',       ar: 'الكمترى',    color: 'green' },
    { id: 'gapple',     e: '🍏', en: 'green apples', ar: 'التفاح الأخضر', color: 'green' },
    { id: 'broccoli',   e: '🥦', en: 'broccoli',    ar: 'البروكلى',   color: 'green' },
    { id: 'kiwi',       e: '🥝', en: 'kiwis',       ar: 'الكيوى',     color: 'green' },
    { id: 'grapes',     e: '🍇', en: 'grapes',      ar: 'العنب',      color: 'purple' },
    { id: 'eggplant',   e: '🍆', en: 'eggplants',   ar: 'الباذنجان',  color: 'purple' }
  ];

  const ANIMALS = [
    { id: 'cow',      e: '🐄', en: 'cow',      ar: 'البقرة',  sound: 'Moo, moo!',        arSays: 'البقرة بتقول مووو' },
    { id: 'cat',      e: '🐱', en: 'cat',      ar: 'القطة',   sound: 'Meow!',            arSays: 'القطة بتقول نياو' },
    { id: 'dog',      e: '🐶', en: 'dog',      ar: 'الكلب',   sound: 'Woof, woof!',      arSays: 'الكلب بيقول هو هو' },
    { id: 'duck',     e: '🦆', en: 'duck',     ar: 'البطة',   sound: 'Quack, quack!',    arSays: 'البطة بتقول كواك كواك' },
    { id: 'sheep',    e: '🐑', en: 'sheep',    ar: 'الخروف',  sound: 'Baa, baa!',        arSays: 'الخروف بيقول ماااء' },
    { id: 'lion',     e: '🦁', en: 'lion',     ar: 'الأسد',   sound: 'Roar!',            arSays: 'الأسد بيزأر' },
    { id: 'chicken',  e: '🐔', en: 'chicken',  ar: 'الفرخة',  sound: 'Cluck, cluck!',    arSays: 'الفرخة بتقول كاك كاك' },
    { id: 'horse',    e: '🐴', en: 'horse',    ar: 'الحصان',  sound: 'Neigh!',           arSays: 'الحصان بيصهل' },
    { id: 'frog',     e: '🐸', en: 'frog',     ar: 'الضفدع',  sound: 'Ribbit, ribbit!',  arSays: 'الضفدع بيقول نق نق' },
    { id: 'monkey',   e: '🐵', en: 'monkey',   ar: 'القرد',   sound: 'Ooh ooh, aah aah!', arSays: 'القرد بيقول أوو أوو' },
    { id: 'bird',     e: '🐦', en: 'bird',     ar: 'العصفورة', sound: 'Tweet, tweet!',   arSays: 'العصفورة بتقول زقزقة' },
    { id: 'elephant', e: '🐘', en: 'elephant', ar: 'الفيل',   sound: 'Toot!',            arSays: 'الفيل بيقول توووت' }
  ];
  const ANIMALS_SMALL = ['cow', 'cat', 'dog', 'duck', 'sheep', 'chicken'];

  const MEMORY_ITEMS = [
    { e: '🐶', en: 'dog', ar: 'كلب' }, { e: '🐱', en: 'cat', ar: 'قطة' },
    { e: '🍎', en: 'apple', ar: 'تفاحة' }, { e: '🍌', en: 'banana', ar: 'موزة' },
    { e: '🚗', en: 'car', ar: 'عربية' }, { e: '⭐', en: 'star', ar: 'نجمة' },
    { e: '🐟', en: 'fish', ar: 'سمكة' }, { e: '🌸', en: 'flower', ar: 'وردة' },
    { e: '🦋', en: 'butterfly', ar: 'فراشة' }, { e: '⚽', en: 'ball', ar: 'كورة' },
    { e: '🐘', en: 'elephant', ar: 'فيل' }, { e: '🍓', en: 'strawberry', ar: 'فراولة' }
  ];

  const STICKERS = ['🦄', '🚀', '🌈', '🦁', '🐳', '🍦', '🎠', '🦖', '🐼', '🚂', '🌻', '🐙',
    '🦊', '🍭', '🏰', '🐢', '🎨', '🦜', '🐬', '🚁', '🧁', '🐝', '🌙', '🐧', '🎪', '🦒', '🍉', '🛸', '🐨', '🏆'];

  const PRAISE_EN = ['Great job!', 'Super!', 'Well done!', 'Amazing!', 'You did it!', 'Awesome!'];
  const PRAISE_AR = ['شاطر!', 'برافو عليك!', 'عاش!', 'جميل جداً!', 'هايل!', 'أحسنت!'];

  const byId = (arr, id) => arr.find(x => x.id === id);
  const shuffle = a => { const b = a.slice(); for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } return b; };
  const pick = a => a[Math.floor(Math.random() * a.length)];
  const rand = (a, b) => a + Math.random() * (b - a);
  const randInt = (a, b) => Math.floor(rand(a, b + 1));

  return {
    COLORS, COLORS_SMALL, SHAPES, SHAPES_SMALL, SHAPE_THINGS, NUMBERS_EN, NUMBERS_AR, COUNT_OBJECTS,
    FRUITS, ANIMALS, ANIMALS_SMALL, MEMORY_ITEMS, STICKERS, PRAISE_EN, PRAISE_AR,
    byId, shuffle, pick, rand, randInt,
    color: id => byId(COLORS, id), shape: id => byId(SHAPES, id), animal: id => byId(ANIMALS, id)
  };
})();
