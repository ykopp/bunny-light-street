// Each tier visits all four outings. Keep audio IDs stable for narration and replay.
export const englishBank = [
  // 1 · Listen for a familiar word or action.
  {
    audio:'en-01', tier:1, trip:0, skill:'动物名称',
    text:'Hello, frog!', hint:'雨停了，找找呱呱叫的小伙伴。', confirmation:'Hello, little frog!',
    options:[{label:'青蛙',art:'🐸'},{label:'小狗',art:'🐶'}], answer:[0],
  },
  {
    audio:'en-02', tier:1, trip:0, skill:'天气',
    text:'Look! The sun!', hint:'哪一个会发光，晒在身上暖洋洋？', confirmation:'The sun is out!',
    options:[{label:'雨云',art:'🌧️'},{label:'太阳',art:'☀️'},{label:'雪花',art:'❄️'}], answer:[1],
  },
  {
    audio:'en-03', tier:1, trip:0, skill:'表情',
    text:'Who is sleepy?', hint:'灯会快结束了，谁闭上眼睛想睡觉了？', confirmation:'So sleepy! Good night!',
    options:[{label:'笑脸',art:'😄'},{label:'哭脸',art:'😭'},{label:'睡着的脸',art:'😴'}], answer:[2],
  },
  {
    audio:'en-04', tier:1, trip:1, skill:'蔬菜名称',
    text:'A carrot for me, please.', hint:'小兔想吃一根橙色的、长长的蔬菜。', confirmation:'A carrot! Thank you!',
    cue:'🐰', options:[{label:'玉米',art:'🌽'},{label:'胡萝卜',art:'🥕'},{label:'西兰花',art:'🥦'}], answer:[1],
  },
  {
    audio:'en-05', tier:1, trip:1, skill:'餐具名称',
    text:'Where is my spoon?', hint:'喝汤时，用什么舀一勺？', confirmation:'Here is my spoon!',
    cue:'🍲', options:[{label:'勺子',art:'🥄'},{label:'筷子',art:'🥢'}], answer:[0],
  },
  {
    audio:'en-06', tier:1, trip:1, skill:'动物叫声',
    text:'Meow! Who is it?', hint:'野餐篮旁边传来喵喵声。', confirmation:'A cat! Meow!',
    options:[{label:'小猪',art:'🐷'},{label:'小牛',art:'🐮'},{label:'小猫',art:'🐱'}], answer:[2],
  },
  {
    audio:'en-07', tier:1, trip:2, skill:'打招呼',
    text:'Wave hello!', hint:'花车来了，伸出小手挥一挥。', confirmation:'Hello, everyone!',
    options:[{label:'挥手',art:'👋'},{label:'鼓掌',art:'👏'}], answer:[0],
  },
  {
    audio:'en-08', tier:1, trip:2, skill:'乐器名称',
    text:'Play the drum!', hint:'用小鼓槌敲一敲，咚咚咚！', confirmation:'Boom, boom, boom!',
    options:[{label:'小号',art:'🎺'},{label:'小鼓',art:'🥁'},{label:'吉他',art:'🎸'}], answer:[1],
  },
  {
    audio:'en-09', tier:1, trip:2, skill:'动作',
    text:'Run, run, run!', hint:'谁正迈开大步，跑去追花车？', confirmation:'Run fast!',
    options:[{label:'游泳',art:'🏊'},{label:'骑车',art:'🚴'},{label:'跑步',art:'🏃'}], answer:[2],
  },
  {
    audio:'en-10', tier:1, trip:3, skill:'水果名称',
    text:'Find the strawberry.', hint:'找一颗红红的、身上有小点点的水果。', confirmation:'A strawberry! Yum!',
    options:[{label:'草莓',art:'🍓'},{label:'梨',art:'🍐'},{label:'葡萄',art:'🍇'}], answer:[0],
  },
  {
    audio:'en-11', tier:1, trip:3, skill:'饮品名称',
    text:'Some milk, please.', hint:'小牛送来的白白的饮料在哪里？', confirmation:'Milk! Thank you!',
    options:[{label:'果汁盒',art:'🧃'},{label:'牛奶',art:'🥛'}], answer:[1],
  },
  {
    audio:'en-12', tier:1, trip:3, skill:'冷热',
    text:'Which one is cold?', hint:'摸一摸会冰冰凉凉，放久了还会化成水。', confirmation:'Ice is cold!',
    options:[{label:'火焰',art:'🔥'},{label:'热汤',art:'🍲'},{label:'冰块',art:'🧊'}], answer:[2],
  },

  // 2 · Match a feature, a purpose or a request.
  {
    audio:'en-13', tier:2, trip:0, skill:'雨天穿戴',
    text:'My feet are wet. I need boots!', hint:'雨地里有水坑，选穿在脚上的那一双。', confirmation:'Boots on! Splash!',
    options:[{label:'手套',art:'🧤'},{label:'一双靴子',art:'👢👢'},{label:'帽子',art:'🧢'}], answer:[1],
  },
  {
    audio:'en-14', tier:2, trip:0, skill:'颜色特征',
    text:'Find the bird with pink feathers.', hint:'灯会上来了三只鸟，谁的羽毛是粉色的？', confirmation:'A pink bird!',
    options:[{label:'企鹅',art:'🐧'},{label:'小鸡',art:'🐥'},{label:'火烈鸟',art:'🦩'}], answer:[2],
  },
  {
    audio:'en-15', tier:2, trip:0, skill:'大小和类别',
    text:'Light the big candle.', hint:'先找蜡烛，再看哪一支更大。', confirmation:'The big candle is bright!',
    options:[{label:'小蜡烛',art:'🕯️',size:'small'},{label:'大蜡烛',art:'🕯️',size:'big'},{label:'大灯笼',art:'🏮',size:'big'}], answer:[1],
  },
  {
    audio:'en-16', tier:2, trip:1, skill:'生活习惯',
    text:'Time to wash my hands. Soap, please!', hint:'吃点心前，什么能搓出泡泡洗小手？', confirmation:'Soap and bubbles!',
    options:[{label:'肥皂',art:'🧼'},{label:'牙刷',art:'🪥'},{label:'帽子',art:'🧢'}], answer:[0],
  },
  {
    audio:'en-17', tier:2, trip:1, skill:'形状辨认',
    text:'Can I have the round cookie?', hint:'找找看，哪块点心圆圆的，像小车轮？', confirmation:'One round cookie!',
    options:[{label:'三角形披萨',art:'🍕'},{label:'圆饼干',art:'🍪'},{label:'长面包',art:'🥖'}], answer:[1],
  },
  {
    audio:'en-18', tier:2, trip:1, skill:'听数配物',
    text:'Two cherries, please.', hint:'数一数，两颗樱桃连在一起才是一对。', confirmation:'One, two! Two cherries!',
    options:[{label:'两颗草莓',art:'🍓🍓'},{label:'四颗樱桃',art:'🍒🍒'},{label:'两颗樱桃',art:'🍒'}], answer:[2],
  },
  {
    audio:'en-19', tier:2, trip:2, skill:'动物花纹',
    text:'Who has black and white stripes?', hint:'找一找，谁身上有黑白相间的一道道条纹？', confirmation:'A zebra with stripes!',
    options:[{label:'斑马',art:'🦓'},{label:'熊猫',art:'🐼'},{label:'长颈鹿',art:'🦒'}], answer:[0],
  },
  {
    audio:'en-20', tier:2, trip:2, skill:'动作辨认',
    text:'Clap your hands for the dancers!', hint:'为花车上的舞蹈鼓鼓掌，哪张图是两只手在拍？', confirmation:'Clap, clap! Well done!',
    options:[{label:'挥手',art:'👋'},{label:'竖大拇指',art:'👍'},{label:'鼓掌',art:'👏'}], answer:[2],
  },
  {
    audio:'en-21', tier:2, trip:2, skill:'交通工具',
    text:'Which one flies in the sky?', hint:'花车在地上走，谁能飞到云朵旁边？', confirmation:'The plane can fly!',
    options:[{label:'小船',art:'⛵'},{label:'飞机',art:'✈️'},{label:'火车',art:'🚂'}], answer:[1],
  },
  {
    audio:'en-22', tier:2, trip:3, skill:'味道',
    text:'Which fruit tastes sour?', hint:'哪种黄色水果酸得让人眯起眼睛？', confirmation:'A sour lemon!',
    options:[{label:'柠檬',art:'🍋'},{label:'香蕉',art:'🍌'},{label:'西瓜',art:'🍉'}], answer:[0],
  },
  {
    audio:'en-23', tier:2, trip:3, skill:'大小和类别',
    text:'Pick the little pear.', hint:'果汁摊要一个梨，选两只梨里小的那只。', confirmation:'A little pear!',
    options:[{label:'小桃子',art:'🍑',size:'small'},{label:'大梨',art:'🍐',size:'big'},{label:'小梨',art:'🍐',size:'small'}], answer:[2],
  },
  {
    audio:'en-24', tier:2, trip:3, skill:'身体部位',
    text:'Smell the juice. Use your nose!', hint:'闻一闻果汁香不香，要用脸上的什么地方？', confirmation:'My nose! It smells good!',
    options:[{label:'耳朵',art:'👂'},{label:'鼻子',art:'👃'},{label:'眼睛',art:'👀'}], answer:[1],
  },

  // 3 · Listen for a whole question or remember two different actions.
  {
    audio:'en-25', tier:3, trip:0, skill:'生活场所',
    text:'Where does a fish live?', hint:'小鱼要回家，找一个能让它游泳的地方。', confirmation:'In the water!',
    cue:'🐟', options:[{label:'小房子',art:'🏠'},{label:'树林',art:'🌳🌳'},{label:'水里',art:'🌊'}], answer:[2],
  },
  {
    audio:'en-26', tier:3, trip:0, skill:'动物谜语',
    text:'I move slowly. I carry my house. Who am I?', hint:'雨后慢慢爬，背上有个小房子。', confirmation:'A little snail!',
    options:[{label:'蝴蝶',art:'🦋'},{label:'蜗牛',art:'🐌'},{label:'蚂蚁',art:'🐜'}], answer:[1],
  },
  {
    audio:'en-27', tier:3, trip:0, skill:'夜空顺序',
    text:'Tap the moon, then the star.', hint:'先找弯弯的月亮，再找亮晶晶的星星。', confirmation:'The moon and the star!',
    options:[{label:'星星',art:'⭐'},{label:'太阳',art:'☀️'},{label:'月亮',art:'🌙'},{label:'云朵',art:'☁️'}], answer:[2,0],
  },
  {
    audio:'en-28', tier:3, trip:1, skill:'动物谜语',
    text:'I have long ears. I love carrots. Who am I?', hint:'谁有两只长耳朵，又喜欢吃胡萝卜？', confirmation:'A rabbit!',
    options:[{label:'兔子',art:'🐰'},{label:'小熊',art:'🐻'},{label:'小狗',art:'🐶'}], answer:[0],
  },
  {
    audio:'en-29', tier:3, trip:1, skill:'生活对话',
    text:'I am tired. Where can I sit down?', hint:'走累了，找一把有靠背的椅子坐下歇一歇。', confirmation:'On the chair!',
    options:[{label:'风筝',art:'🪁'},{label:'椅子',art:'🪑'},{label:'餐叉和刀',art:'🍴'}], answer:[1],
  },
  {
    audio:'en-30', tier:3, trip:1, skill:'野餐顺序',
    text:'First the sandwich, then the milk.', hint:'先拿夹着菜的三明治，再拿白白的牛奶。', confirmation:'A sandwich and milk!',
    options:[{label:'牛奶',art:'🥛'},{label:'面包圈',art:'🥯'},{label:'果汁',art:'🧃'},{label:'三明治',art:'🥪'}], answer:[3,0],
  },
  {
    audio:'en-31', tier:3, trip:2, skill:'交通谜语',
    text:'I have two wheels and pedals. What am I?', hint:'哪一种车有两个轮子，还要用脚蹬？', confirmation:'A bike!',
    options:[{label:'帆船',art:'⛵'},{label:'自行车',art:'🚲'},{label:'飞机',art:'✈️'}], answer:[1],
  },
  {
    audio:'en-32', tier:3, trip:2, skill:'动物和声音',
    text:'Who can roar like a king?', hint:'谁的脸旁有一圈鬃毛，能发出响亮的吼声？', confirmation:'The lion! Roar!',
    options:[{label:'山羊',art:'🐐'},{label:'猴子',art:'🐵'},{label:'狮子',art:'🦁'}], answer:[2],
  },
  {
    audio:'en-33', tier:3, trip:2, skill:'演出顺序',
    text:'Play the drum, then clap your hands.', hint:'先听咚咚鼓响，再拍拍手。', confirmation:'Drum, then clap!',
    options:[{label:'鼓掌',art:'👏'},{label:'小鼓',art:'🥁'},{label:'小号',art:'🎺'},{label:'挥手',art:'👋'}], answer:[1,0],
  },
  {
    audio:'en-34', tier:3, trip:3, skill:'水果谜语',
    text:'I am green outside and red inside. What am I?', hint:'看看切开的水果，谁有绿色的皮和红色的果肉？', confirmation:'A watermelon!',
    options:[{label:'西瓜',art:'🍉'},{label:'橙子',art:'🍊'},{label:'猕猴桃',art:'🥝'}], answer:[0],
  },
  {
    audio:'en-35', tier:3, trip:3, skill:'顾客点单',
    text:'I am thirsty. Can I have some grape juice?', hint:'客人想喝葡萄汁，找找一串串的紫色水果。', confirmation:'Grape juice, please!',
    options:[{label:'橙汁',art:'🍊🥤'},{label:'葡萄汁',art:'🍇🥤'},{label:'梨汁',art:'🍐🥤'}], answer:[1],
  },
  {
    audio:'en-36', tier:3, trip:3, skill:'制作顺序',
    text:'Pick a peach, then add ice.', hint:'先选桃子，再加一块冰。', confirmation:'Peach juice with ice!',
    options:[{label:'冰块',art:'🧊'},{label:'草莓',art:'🍓'},{label:'桃子',art:'🍑'},{label:'牛奶',art:'🥛'}], answer:[2,0],
  },
];
