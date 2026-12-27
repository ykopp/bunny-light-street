// Stable recording IDs. The indexes in answer refer to the cards before shuffling.
const card = (label, art) => ({label, art});

export const worldBank = [
  // 第一档 · 听声音，认物件，帮朋友找工具
  {
    audio:'world-01', trip:0, tier:1, skill:'听声辨物', cue:'🌧️🍃',
    text:'雨停啦！池塘边谁在呱呱叫？', hint:'它会蹦，还穿着绿衣裳。', confirmation:'呱呱！小青蛙来啦！',
    options:[card('小猫','🐱'),card('青蛙','🐸'),card('小狗','🐶')], answer:[1],
  },
  {
    audio:'world-02', trip:0, tier:1, skill:'工具用途', cue:'🌙👣',
    text:'小路黑黑的，拿什么照亮脚下？', hint:'按一下，它会发光。', confirmation:'手电筒一亮，看清路啦！',
    options:[card('手电筒','🔦'),card('扫帚','🧹')], answer:[0],
  },
  {
    audio:'world-03', trip:0, tier:1, skill:'身体配对', cue:'🦶',
    text:'去看灯会，给小脚穿上什么？', hint:'脚趾头要藏在里面。', confirmation:'穿好鞋，出发啦！',
    options:[card('帽子','🧢'),card('手套','🧤'),card('鞋子','👟')], answer:[2],
  },
  {
    audio:'world-04', trip:1, tier:1, skill:'餐具选择', cue:'🍲',
    text:'小鸭想舀一口汤，用什么呢？', hint:'它有个小窝，能盛住汤。', confirmation:'小勺子，舀一口！',
    options:[card('筷子','🥢'),card('勺子','🥄'),card('牙刷','🪥')], answer:[1],
  },
  {
    audio:'world-05', trip:1, tier:1, skill:'动物特征', cue:'🥕',
    text:'谁竖着长耳朵，蹦蹦跳跳来野餐？', hint:'看看谁的耳朵又长又直。', confirmation:'小兔子，快来坐！',
    options:[card('兔子','🐰'),card('小熊','🐻'),card('小猪','🐷')], answer:[0],
  },
  {
    audio:'world-06', trip:1, tier:1, skill:'自然配对', cue:'🐝',
    text:'小蜜蜂给面包带来了什么？', hint:'它采了花蜜，酿出甜甜的宝贝。', confirmation:'蜂蜜抹在面包上，真香！',
    options:[card('鸡蛋','🥚'),card('奶酪','🧀'),card('蜂蜜','🍯')], answer:[2],
  },
  {
    audio:'world-07', trip:2, tier:1, skill:'乐器辨认', cue:'🎶',
    text:'咚咚咚！花车上敲响了什么？', hint:'用两根小棒轮流敲。', confirmation:'小鼓咚咚，花车动啦！',
    options:[card('小鼓','🥁'),card('小提琴','🎻'),card('小号','🎺')], answer:[0],
  },
  {
    audio:'world-08', trip:2, tier:1, skill:'材料用途', cue:'🎨',
    text:'给花车画一朵云，用哪样工具？', hint:'尖尖的毛，蘸上颜料就能画。', confirmation:'画笔一挥，白云飘！',
    options:[card('手套','🧤'),card('画笔','🖌️'),card('钥匙','🔑')], answer:[1],
  },
  {
    audio:'world-09', trip:2, tier:1, skill:'交通工具', cue:'🌊',
    text:'游行队伍要过河，坐什么能浮在水面？', hint:'看看谁有白色的帆。', confirmation:'坐上帆船，乘风出发！',
    options:[card('自行车','🚲'),card('火车','🚂'),card('帆船','⛵')], answer:[2],
  },
  {
    audio:'world-10', trip:3, tier:1, skill:'味觉联想',
    text:'酸得小鸭眯起眼！它咬了哪种水果？', hint:'黄黄的，切开能挤出酸汁。', confirmation:'是柠檬！酸溜溜！',
    options:[card('西瓜','🍉'),card('柠檬','🍋'),card('香蕉','🍌')], answer:[1],
  },
  {
    audio:'world-11', trip:3, tier:1, skill:'外形观察',
    text:'哪种水果一颗颗挤在一起，长成一串？', hint:'找一串紫色的小圆球。', confirmation:'一串葡萄，挤呀挤！',
    options:[card('葡萄','🍇'),card('菠萝','🍍'),card('桃子','🍑')], answer:[0],
  },
  {
    audio:'world-12', trip:3, tier:1, skill:'冷热感知', cue:'🥤',
    text:'果汁想变凉，放进去什么最合适？', hint:'它冻得硬硬的，摸起来冰冰的。', confirmation:'冰块扑通，果汁凉啦！',
    options:[card('面包','🍞'),card('糖果','🍬'),card('冰块','🧊')], answer:[2],
  },

  // 第二档 · 看图找位置，观察变化，推断原因
  {
    audio:'world-13', trip:0, tier:2, skill:'上下方位', cue:'🏮⭐🌙\n🐭🐱🐶',
    text:'谁躲在星星的正下方？', hint:'找到星星，眼睛直直往下看。', confirmation:'小猫躲在星星的正下方。',
    options:[card('小狗','🐶'),card('小老鼠','🐭'),card('小猫','🐱')], answer:[2],
  },
  {
    audio:'world-14', trip:0, tier:2, skill:'天气变化', cue:'🌧️☀️',
    text:'太阳雨后，天上会挂起什么彩色的桥？', hint:'弯弯一道，有好多种颜色。', confirmation:'彩虹桥，挂上天！',
    options:[card('彩虹','🌈'),card('闪电','⚡'),card('雪花','❄️')], answer:[0],
  },
  {
    audio:'world-15', trip:0, tier:2, skill:'痕迹推断', cue:'👣👣',
    text:'泥地里有光脚丫的印子。谁刚走过？', hint:'瞧，每只脚上还有小脚趾呢。', confirmation:'是光着脚的小朋友！',
    options:[card('小鸭','🦆'),card('小朋友','🧒'),card('小狗','🐕')], answer:[1],
  },
  {
    audio:'world-16', trip:1, tier:2, skill:'观察分类', cue:'🍓🍐',
    text:'野餐篮只装水果，哪样东西要拿出来？', hint:'找找哪样是烤出来的。', confirmation:'饼干搬家，水果留在篮子里！',
    options:[card('橘子','🍊'),card('饼干','🍪'),card('樱桃','🍒')], answer:[1],
  },
  {
    audio:'world-17', trip:1, tier:2, skill:'中间位置', cue:'🐼🐵🐷🐰🐻',
    text:'野餐排排坐，谁坐在小猴和小兔中间？', hint:'它一边挨着小猴，一边挨着小兔。', confirmation:'小猪坐在它俩中间！',
    options:[card('小熊','🐻'),card('熊猫','🐼'),card('小猪','🐷')], answer:[2],
  },
  {
    audio:'world-18', trip:1, tier:2, skill:'生活顺序',
    text:'小手沾了泥，想吃三明治。先点洗手，再点吃的。', hint:'先找能洗手的水龙头。', confirmation:'手洗干净，再吃三明治！',
    options:[card('洗手','🚰'),card('踢球','⚽'),card('三明治','🥪')], answer:[0,2],
  },
  {
    audio:'world-19', trip:2, tier:2, skill:'方向配对', cue:'🚩⬆️',
    text:'花车往上走，哪支箭头跟它正好反着？', hint:'一个朝天，一个朝地。', confirmation:'向下和向上，方向相反！',
    options:[card('向左','⬅️'),card('向下','⬇️'),card('向右','➡️')], answer:[1],
  },
  {
    audio:'world-20', trip:2, tier:2, skill:'物体变化', cue:'🧊☀️',
    text:'冰雕花车晒着太阳，冰全化了，剩下什么？', hint:'它会流，能滴答滴答往下掉。', confirmation:'冰化成了水！',
    options:[card('水滴','💧'),card('石头','🪨'),card('雪花','❄️')], answer:[0],
  },
  {
    audio:'world-21', trip:2, tier:2, skill:'局部观察', cue:'🐶🌻🎈\n🐶❔🎈',
    text:'花车照片少了什么？看看问号的位置。', hint:'对着照片，看看气球旁边。', confirmation:'向日葵回到小狗和气球中间啦！',
    options:[card('气球','🎈'),card('小狗','🐶'),card('向日葵','🌻')], answer:[2],
  },
  {
    audio:'world-22', trip:3, tier:2, skill:'整体与部分', cue:'🥝',
    text:'果汁摊切开了猕猴桃。它里面的小籽是什么颜色？', hint:'看果肉里一圈小点点。', confirmation:'黑黑的小籽围成一圈！',
    options:[card('绿色','🟢'),card('黑色','⚫'),card('红色','🔴')], answer:[1],
  },
  {
    audio:'world-23', trip:3, tier:2, skill:'功能配对', cue:'🔒🧃',
    text:'果汁箱上了锁。先点开锁的东西，再点果汁。', hint:'找找能插进锁孔的东西。', confirmation:'钥匙一转，取出果汁！',
    options:[card('果汁','🧃'),card('铅笔','✏️'),card('钥匙','🔑')], answer:[2,0],
  },
  {
    audio:'world-24', trip:3, tier:2, skill:'位置对照', cue:'🍍🍉🍑\n🐘🐯🐼',
    text:'小老虎抬头，正上方是哪种水果？', hint:'从老虎的鼻子往正上方看。', confirmation:'西瓜就在小老虎头顶！',
    options:[card('西瓜','🍉'),card('桃子','🍑'),card('菠萝','🍍')], answer:[0],
  },

  // 第三档 · 合并线索、排除干扰、给故事排序
  {
    audio:'world-25', trip:0, tier:3, skill:'双重线索',
    text:'灯谜来啦！我会飞，晚上还会咕咕叫。我是谁？', hint:'找有翅膀、眼睛圆圆的夜行朋友。', confirmation:'猫头鹰，夜里睁大眼！',
    options:[card('蝴蝶','🦋'),card('猫头鹰','🦉'),card('小猫','🐱')], answer:[1],
  },
  {
    audio:'world-26', trip:0, tier:3, skill:'自然顺序',
    text:'先点种子，再点小苗，最后点花。', hint:'还没发芽时，小小的它藏在土里。', confirmation:'种子发芽，小苗开花！',
    options:[card('花','🌼'),card('小苗','🌱'),card('种子','🫘')], answer:[2,1,0],
  },
  {
    audio:'world-27', trip:0, tier:3, skill:'排除推理', cue:'🐶🐰🐼',
    text:'谁提走了花灯？没有兔耳朵，也没有黑眼圈。', hint:'先排除小兔，再看看谁有黑眼圈。', confirmation:'汪汪！小狗提着灯来啦！',
    options:[card('小狗','🐶'),card('熊猫','🐼'),card('兔子','🐰')], answer:[0],
  },
  {
    audio:'world-28', trip:1, tier:3, skill:'情境推理', cue:'🐜🐜🍰',
    text:'小蚂蚁来啦！蛋糕要盖好，还想看见它。选什么？', hint:'要能挡住蚂蚁，又能透过它看东西。', confirmation:'透明的玻璃罐，盖好还能看见！',
    options:[card('纸箱','📦'),card('盘子','🍽️'),card('透明玻璃罐','🫙')], answer:[2],
  },
  {
    audio:'world-29', trip:1, tier:3, skill:'按需分配', cue:'🐰➡️🐒',
    text:'先给兔子送胡萝卜，再给小猴送香蕉。', hint:'先找橙色的，再找弯弯的。', confirmation:'小兔有胡萝卜，小猴有香蕉！',
    options:[card('香蕉','🍌'),card('胡萝卜','🥕'),card('草莓','🍓')], answer:[1,0],
  },
  {
    audio:'world-30', trip:1, tier:3, skill:'比较找缺', cue:'🥪🍐🧀🍪\n🍐🍪🥪',
    text:'下面的野餐篮少带了哪样食物？', hint:'上下找一样的，看看谁落单了。', confirmation:'找到了！下面少了奶酪。',
    options:[card('三明治','🥪'),card('饼干','🍪'),card('奶酪','🧀'),card('梨','🍐')], answer:[2],
  },
  {
    audio:'world-31', trip:2, tier:3, skill:'动作排序',
    text:'花车要表演啦！先敲鼓，再吹号，最后拍手。', hint:'听，咚咚咚，嘟嘟嘟，啪！', confirmation:'小鼓、小号、拍拍手！',
    options:[card('拍手','👏'),card('小鼓','🥁'),card('小号','🎺')], answer:[1,2,0],
  },
  {
    audio:'world-32', trip:2, tier:3, skill:'空间推理', cue:'🎺🥁🎸\n🐼🦊🐯',
    text:'谁站在小鼓下面？先点它，再点脸上有条纹的朋友。', hint:'先看鼓的下面，再找脸上有条纹的。', confirmation:'先小狐狸，再小老虎！',
    options:[card('小老虎','🐯'),card('熊猫','🐼'),card('小狐狸','🦊')], answer:[2,0],
  },
  {
    audio:'world-33', trip:2, tier:3, skill:'组合辨认',
    text:'找一辆花车，带着星星和气球，没带花。', hint:'两样都要有，看到花就换一辆。', confirmation:'星星配气球，这辆车找对了！',
    options:[card('星星和气球','⭐🎈'),card('气球和花','🎈🌼'),card('星星和花','⭐🌼'),card('星星、气球和花','⭐🎈🌼')], answer:[0],
  },
  {
    audio:'world-34', trip:3, tier:3, skill:'双重分类',
    text:'小鸭要红色的水果，不要草莓。选哪个？', hint:'找红色的，再排除有小点点的草莓。', confirmation:'红苹果，来一杯苹果汁！',
    options:[card('草莓','🍓'),card('青苹果','🍏'),card('红苹果','🍎'),card('葡萄','🍇')], answer:[2],
  },
  {
    audio:'world-35', trip:3, tier:3, skill:'生活顺序',
    text:'果园开工啦！先点果树，再点橘子，最后点果汁。', hint:'从树上摘下果子，再榨成果汁。', confirmation:'树上摘橘子，榨出橘子汁！',
    options:[card('橘子','🍊'),card('果汁','🥤'),card('果树','🌳')], answer:[2,0,1],
  },
  {
    audio:'world-36', trip:3, tier:3, skill:'线索追踪', cue:'🐻🍓\n🐰🍉',
    text:'看看点单图。先点要西瓜的小客人，再点小熊要的水果。', hint:'西瓜旁边是谁？小熊旁边又是什么？', confirmation:'小兔要西瓜，小熊要草莓！',
    options:[card('小熊','🐻'),card('小兔','🐰'),card('西瓜','🍉'),card('草莓','🍓')], answer:[1,3],
  },
];
