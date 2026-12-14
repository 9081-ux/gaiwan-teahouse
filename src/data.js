export const TEAS = [
  { id:'jasmine', name:{en:'Jasmine Green', zh:'茉莉花茶'}, price:16, cost:9, temp:'warm', ideal:[42,68], unlock:1, note:{en:'Bright, familiar, endlessly refillable.', zh:'清亮亲切，越续越有滋味。'} },
  { id:'maofeng', name:{en:'Mengding Maofeng', zh:'蒙顶毛峰'}, price:24, cost:14, temp:'warm', ideal:[46,70], unlock:1, note:{en:'Chestnut sweetness from Mengding Mountain.', zh:'蒙顶山气，栗香回甘。'} },
  { id:'biluochun', name:{en:'Biluochun', zh:'碧螺春'}, price:28, cost:16, temp:'cool', ideal:[34,58], unlock:1, note:{en:'Delicate spirals; too much heat bruises it.', zh:'卷曲细嫩，忌沸水直冲。'} },
  { id:'puer', name:{en:'Aged Pu-erh', zh:'陈年普洱'}, price:26, cost:15, temp:'boiling', ideal:[58,84], unlock:1, note:{en:'Dark, patient, made for long conversations.', zh:'沉稳耐泡，宜长谈。'} },
  { id:'oolong', name:{en:'Tieguanyin Oolong', zh:'铁观音'}, price:30, cost:20, temp:'boiling', ideal:[54,80], unlock:5, note:{en:'Orchid aroma and a clean mineral finish.', zh:'兰香清冽，喉韵干净。'} },
  { id:'white', name:{en:'White Peony', zh:'白牡丹'}, price:32, cost:21, temp:'cool', ideal:[36,60], unlock:9, note:{en:'Soft hay, apricot, quiet confidence.', zh:'毫香杏韵，温润安静。'} },
  { id:'darktea', name:{en:'Ya’an Dark Tea', zh:'雅安藏茶'}, price:22, cost:12, temp:'boiling', ideal:[60,86], unlock:10, note:{en:'Fermented and earthy — the elders’ winter coat.', zh:'发酵醇厚，是老人们的冬衣。'} },
  { id:'red', name:{en:'Gongfu Red Tea', zh:'工夫红茶'}, price:34, cost:24, temp:'warm', ideal:[48,74], unlock:13, note:{en:'Honeyed and generous, best shared slowly.', zh:'蜜香醇厚，宜慢慢分饮。'} },
  { id:'reserve', name:{en:'Old-Tree Reserve', zh:'古树珍藏'}, price:52, cost:38, temp:'boiling', ideal:[62,86], unlock:17, note:{en:'A small cake kept for people who notice.', zh:'小小一饼，只待懂茶的人。'} },
  { id:'zhuyeqing', name:{en:'Zhuyeqing', zh:'竹叶青'}, price:44, cost:31, temp:'cool', ideal:[38,62], unlock:21, note:{en:'Emei Mountain leaves, standing upright in the cup.', zh:'峨眉山茶，芽叶在杯中竖立。'} }
];

export const SNACKS = [
  { id:'seeds', name:{en:'Roasted Seeds', zh:'瓜子'}, price:8, cost:5, unlock:1 },
  { id:'peanuts', name:{en:'Sichuan Peanuts', zh:'怪味花生'}, price:10, cost:6, unlock:1 },
  { id:'cake', name:{en:'Osmanthus Cake', zh:'桂花糕'}, price:14, cost:9, unlock:5 },
  { id:'lianggao', name:{en:'Brown-Sugar Liang Gao', zh:'红糖凉糕'}, price:9, cost:5, unlock:8 },
  { id:'dumpling', name:{en:'Zhong Dumplings', zh:'钟水饺'}, price:18, cost:11, unlock:12 },
  { id:'dohua', name:{en:'Savoury Douhua', zh:'豆花'}, price:12, cost:7, unlock:15 }
];

export const TABLE_LAYOUT = [
  { id:'t1', name:{en:'Window 1', zh:'临窗一'}, zone:'window', capacity:2, x:18, y:30 },
  { id:'t2', name:{en:'Window 2', zh:'临窗二'}, zone:'window', capacity:2, x:36, y:24 },
  { id:'t3', name:{en:'Courtyard 3', zh:'庭院三'}, zone:'courtyard', capacity:4, x:55, y:38 },
  { id:'t4', name:{en:'Courtyard 4', zh:'庭院四'}, zone:'courtyard', capacity:4, x:76, y:30 },
  { id:'t5', name:{en:'Quiet 5', zh:'静角五'}, zone:'quiet', capacity:4, x:28, y:66 },
  { id:'t6', name:{en:'Long Table 6', zh:'长桌六'}, zone:'courtyard', capacity:6, x:64, y:68 },
  { id:'t7', name:{en:'Bamboo 7', zh:'竹影七'}, zone:'quiet', capacity:2, x:86, y:62, upgrade:'bambooTable' },
  { id:'t8', name:{en:'Gallery 8', zh:'回廊八'}, zone:'window', capacity:6, x:45, y:84, upgrade:'galleryTable' }
];

export const ARCHETYPES = [
  { id:'elders', name:{en:'Neighbourhood elders', zh:'街坊老人'}, size:[2,4], zone:'courtyard', patience:95, linger:[70,120], spend:0.82, noise:2, color:'#8c5a3c', icon:'棋' },
  { id:'students', name:{en:'Students', zh:'学生'}, size:[1,3], zone:'window', patience:70, linger:[45,90], spend:0.78, noise:2, color:'#52796f', icon:'书' },
  { id:'poets', name:{en:'Poets & writers', zh:'诗人与写作者'}, size:[1,2], zone:'quiet', patience:80, linger:[80,140], spend:0.9, noise:1, color:'#6d597a', icon:'诗' },
  { id:'families', name:{en:'Families', zh:'一家人'}, size:[3,5], zone:'courtyard', patience:62, linger:[40,75], spend:1.08, noise:4, color:'#bc6c25', icon:'家' },
  { id:'merchants', name:{en:'Shopkeepers', zh:'小店老板'}, size:[2,3], zone:'window', patience:58, linger:[35,65], spend:1.18, noise:3, color:'#355070', icon:'商' },
  { id:'tourists', name:{en:'Curious visitors', zh:'远方客人'}, size:[2,4], zone:'window', patience:74, linger:[50,90], spend:1.28, noise:3, color:'#9d4edd', icon:'游' },
  { id:'musicians', name:{en:'Sichuan opera friends', zh:'川剧票友'}, size:[2,4], zone:'courtyard', patience:88, linger:[75,130], spend:0.95, noise:5, color:'#b23a48', icon:'戏' },
  { id:'workers', name:{en:'Couriers on a break', zh:'歇脚的骑手'}, size:[1,2], zone:'window', patience:42, linger:[20,40], spend:0.86, noise:2, color:'#277da1', icon:'驿' }
];

export const STAFF = [
  { id:'server', name:{en:'Server', zh:'堂倌'}, hire:260, wage:70, max:3, desc:{en:'Guests wait more patiently; tips rise; two servers auto-refill.', zh:'客人更耐心，小费更高；两名堂倌会自动续水。'} },
  { id:'brewer', name:{en:'Tea brewer', zh:'茶博士'}, hire:320, wage:80, max:2, desc:{en:'Widens the perfect-brew window and lifts quality.', zh:'扩大完美冲泡区间并提升品质。'} },
  { id:'host', name:{en:'Host', zh:'掌柜帮手'}, hire:320, wage:80, max:2, desc:{en:'Queue patience, demand and daily harmony improve.', zh:'候座耐心、客流与每日和气提升。'} }
];

export const UPGRADES = [
  { id:'bambooTable', name:{en:'Bamboo corner table', zh:'竹影小桌'}, cost:1500, desc:{en:'Add a quiet two-seat table.', zh:'新增一张静角双人桌。'} },
  { id:'galleryTable', name:{en:'Gallery long table', zh:'回廊长桌'}, cost:2400, desc:{en:'Add a six-seat gathering table.', zh:'新增一张六人长桌。'} },
  { id:'kettle', name:{en:'Copper kettle', zh:'铜壶'}, cost:700, desc:{en:'Brew quality +6 and fewer harsh cups.', zh:'冲泡品质 +6，苦涩更少。'} },
  { id:'calligraphy', name:{en:'Calligraphy wall', zh:'字画墙'}, cost:650, desc:{en:'Culture grows faster; poets linger.', zh:'文化增长更快，文人更愿久坐。'} },
  { id:'plants', name:{en:'Courtyard greens', zh:'庭院绿植'}, cost:520, desc:{en:'Harmony and patience improve.', zh:'和气与耐心提升。'} },
  { id:'stage', name:{en:'Small storytelling stage', zh:'小书场'}, cost:1400, desc:{en:'Story events have stronger effects.', zh:'故事事件效果更强。'} },
  { id:'lanterns', name:{en:'Lantern canopy', zh:'灯笼天棚'}, cost:900, desc:{en:'Evening demand rises; the lane glows.', zh:'傍晚客流提升，巷子亮起来。'} },
  { id:'cellar', name:{en:'Dry tea cellar', zh:'干仓茶窖'}, cost:780, desc:{en:'Spoilage halves; premium tea keeps better.', zh:'损耗减半，好茶更耐存。'} },
  { id:'awning', name:{en:'Canvas awning', zh:'帆布雨棚'}, cost:850, desc:{en:'Rain, heat and cold sting less: guests stay patient in rough weather.', zh:'雨天热天冷天都好过些：坏天气里客人更耐心。'} },
  { id:'bambooChairs', name:{en:'New bamboo chairs', zh:'新竹椅'}, cost:620, desc:{en:'Guests settle happier and linger a little longer.', zh:'坐得舒服，客人更满意，也愿意多坐一会儿。'} }
];

export const WEATHERS = [
  { id:'sun', name:{en:'Clear and mild', zh:'晴和'}, demand:1.0, patience:1.0 },
  { id:'rain', name:{en:'Fine Chengdu rain', zh:'成都细雨'}, demand:1.12, patience:1.12 },
  { id:'heat', name:{en:'Humid heat', zh:'闷热'}, demand:0.9, patience:0.86 },
  { id:'cold', name:{en:'Cold snap', zh:'倒春寒'}, demand:1.05, patience:1.04 },
  { id:'festival', name:{en:'Market day', zh:'赶场天'}, demand:1.28, patience:0.9 }
];

export const EVENTS = [
  { id:'rainRoof', title:{en:'A leak over Table 5', zh:'五号桌上方漏雨'}, body:{en:'Rain finds a crack in the old tiles. A basin would work, but everyone would hear every drop.', zh:'雨水从旧瓦缝里钻进来。放个盆能接住，可每一滴都听得清清楚楚。'}, choices:[
    { text:{en:'Repair it properly (¥420)', zh:'请人修好（¥420）'}, effects:{money:-420, harmony:4, reputation:2}, result:{en:'The roofer leaves tea dust on his shoes and a dry ceiling behind him.', zh:'修瓦师傅鞋上沾着茶灰，屋顶从此干爽。'} },
    { text:{en:'Set out a copper basin', zh:'摆一只铜盆接雨'}, effects:{culture:3, harmony:-2}, result:{en:'By afternoon, two elders are timing their chess moves to the drips.', zh:'到了下午，两位老人竟合着滴水声落子。'} }
  ]},
  { id:'lostWallet', title:{en:'A wallet under the bench', zh:'长凳下的钱包'}, body:{en:'Inside: ¥240, a bus card, and a photograph worn soft at the edges.', zh:'里面有 240 元、一张公交卡，还有一张边缘磨软的照片。'}, choices:[
    { text:{en:'Keep it behind the counter', zh:'放在柜台后等失主'}, effects:{reputation:5, harmony:3}, result:{en:'The owner returns at dusk, flustered, then stays for tea.', zh:'失主黄昏时匆匆赶回，坐下喝了杯茶才走。'} },
    { text:{en:'Ask regulars to spread the word', zh:'请熟客帮忙打听'}, effects:{reputation:3, culture:2}, result:{en:'Three phone calls later, half the lane knows your teahouse is honest.', zh:'三个电话之后，半条巷子都知道这家茶馆靠谱。'} }
  ]},
  { id:'teaPrice', title:{en:'The spring tea costs more', zh:'春茶涨价了'}, body:{en:'Your supplier apologises: rain delayed the picking, and every good leaf is spoken for.', zh:'供货商连连道歉：雨水误了采摘，好叶子都有人订了。'}, choices:[
    { text:{en:'Pay for quality (¥360)', zh:'加钱保品质（¥360）'}, effects:{money:-360, reputation:3}, result:{en:'The first cup smells like a hillside after rain.', zh:'第一杯茶，满是雨后山坡的味道。'} },
    { text:{en:'Blend carefully this week', zh:'这周仔细拼配'}, effects:{culture:2, reputation:-1}, result:{en:'Not the same leaf, but the hand that brews it is honest.', zh:'叶子不同了，冲茶的手还是诚实的。'} }
  ]},
  { id:'schoolVisit', title:{en:'A class wants to visit', zh:'一个班想来研学'}, body:{en:'Twenty children, one teacher, and a worksheet about “old Chengdu”.', zh:'二十个孩子、一位老师，还有一张关于“老成都”的研学单。'}, choices:[
    { text:{en:'Welcome them in the morning (¥90)', zh:'上午欢迎他们来（¥90）'}, effects:{culture:6, harmony:2, money:-90}, result:{en:'They leave with seed husks in their pockets and questions in their notebooks.', zh:'他们口袋里装着瓜子壳，本子上记满问题。'} },
    { text:{en:'Offer a quieter afternoon', zh:'改到安静的下午'}, effects:{culture:4, reputation:2}, result:{en:'The teacher thanks you for protecting the elders’ chess game.', zh:'老师谢谢你护住了老人们的棋局。'} }
  ]},
  { id:'influencer', title:{en:'A camera at the door', zh:'门口来了个镜头'}, body:{en:'A travel creator wants to film “the most authentic teahouse in Chengdu”, loudly.', zh:'一位旅行博主想拍“成都最地道的茶馆”，嗓门不小。'}, choices:[
    { text:{en:'Film, but respect the room', zh:'可以拍，但别扰了茶客'}, effects:{reputation:5, harmony:-2}, result:{en:'The video is kind. The regulars pretend not to watch it twice.', zh:'视频拍得不错，熟客们假装没有看两遍。'} },
    { text:{en:'No filming today', zh:'今天不拍'}, effects:{harmony:4, reputation:-1}, result:{en:'The room exhales. Someone refills your cup without being asked.', zh:'满屋子都松了口气，有人默默给你续了水。'} }
  ]},
  { id:'chessDispute', title:{en:'The chess argument', zh:'棋盘边的争执'}, body:{en:'Two old friends are one move from never speaking again. Again.', zh:'两位老朋友又下到要绝交的那一步了。'}, choices:[
    { text:{en:'Bring fresh tea and mediate (¥45)', zh:'添茶劝和（¥45）'}, effects:{harmony:6, money:-45}, result:{en:'The disputed move becomes a story they will retell for years.', zh:'那步棋，成了他们要讲很多年的故事。'} },
    { text:{en:'Let them settle it', zh:'让他们自己解决'}, effects:{harmony:-3, culture:2}, result:{en:'They settle it. The whole courtyard applauds the loser.', zh:'他们和好了，满院子给输棋的人鼓掌。'} }
  ]},
  { id:'newNeighbour', title:{en:'A new neighbour', zh:'新邻居'}, body:{en:'The empty shop next door may become a bakery, a clinic, or another bubble-tea chain.', zh:'隔壁空铺子可能变成面包房、诊所，或者又一家奶茶连锁。'}, choices:[
    { text:{en:'Invite the baker for tea', zh:'请面包师来喝茶'}, effects:{harmony:4, reputation:2}, result:{en:'Warm rolls and hot tea turn out to be old friends.', zh:'热面包配热茶，原来是老相识。'} },
    { text:{en:'Wait and see', zh:'先看看再说'}, effects:{culture:1}, result:{en:'The lane keeps its own counsel for now.', zh:'巷子暂时什么也不说。'} }
  ]},
  { id:'powerCut', title:{en:'The lights go out', zh:'停电了'}, body:{en:'A summer blackout. The kettle still works; the ceiling fans do not.', zh:'夏日停电。壶还能烧，吊扇却转不动了。'}, choices:[
    { text:{en:'Light candles, slow down', zh:'点蜡烛，慢下来'}, effects:{culture:5, harmony:3, reputation:-1}, result:{en:'Faces look younger by candlelight. Nobody checks a phone for an hour.', zh:'烛光里人人显得年轻，一个小时没人看手机。'} },
    { text:{en:'Close early and rest staff', zh:'提前打烊，让员工休息'}, effects:{harmony:2, money:-180}, result:{en:'You lose an evening and gain a loyal team.', zh:'少赚一晚，换来一支更齐心的队伍。'} }
  ]},
  { id:'strayCat', title:{en:'The cat has chosen you', zh:'猫选了你'}, body:{en:'A thin tabby has started sleeping on the warm step by the kettle. It watches guests the way a landlord watches tenants.', zh:'一只瘦花猫开始睡在水壶边的热台阶上，看客人的眼神像房东看房客。'}, choices:[
    { text:{en:'Keep it: food and a basket (¥150)', zh:'留下它，买猫粮和窝（¥150）'}, effects:{money:-150, harmony:5, reputation:3}, flag:'teahouseCat', result:{en:'Within a week, regulars are bringing it fish and opinions.', zh:'不到一周，熟客们开始给它带鱼，也带意见。'} },
    { text:{en:'Call the rescue station', zh:'请动保站来接'}, effects:{harmony:2, culture:2}, result:{en:'It leaves in a carrier, offended. The step stays warm a while.', zh:'它气呼呼地被装进笼子带走。台阶还热了一阵子。'} }
  ]},
  { id:'earCleaner', title:{en:'The ear-cleaning master', zh:'掏耳朵的师傅'}, body:{en:'Master Deng, tools in a cloth roll, asks to work the room the old way. Half the elders are already tilting their heads.', zh:'邓师傅把家伙卷在布包里，想按老规矩在茶馆里摆摊。一半老人已经把头侧过去了。'}, choices:[
    { text:{en:'Welcome him in, old custom', zh:'请他进来，老规矩'}, effects:{harmony:5, culture:4, reputation:2}, result:{en:'Tiny bells, held breath, and sighs of pure surrender.', zh:'小铃轻响，屏息凝神，然后是心满意足的叹气。'} },
    { text:{en:'One corner only (pitch fee ¥60)', zh:'只在庭院一角（摊位费 ¥60）'}, effects:{money:60, culture:3, harmony:3}, result:{en:'A queue forms by the bamboo. Nobody minds waiting.', zh:'竹影边排起队，没人介意等。'} }
  ]},
  { id:'weddingTea', title:{en:'An engagement tea', zh:'一场订婚茶'}, body:{en:'A young couple who met over your gaiwan want their engagement tea here on Saturday morning — thirty guests, and the regulars would have to give up their tables.', zh:'一对在你家盖碗边认识的年轻人，想周六上午在这里办订婚茶——三十位客人，熟客们得让一上午桌子。'}, choices:[
    { text:{en:'Host it (income ¥380, regulars displaced)', zh:'接下（进账 ¥380，熟客让一上午）'}, effects:{money:380, harmony:-3, reputation:3}, result:{en:'Red dates, longan, and two elders pretending not to cry.', zh:'红枣桂圆，还有两位假装没哭的老人。'} },
    { text:{en:'Decline, protect the regulars’ morning', zh:'婉拒，护住熟客的上午'}, effects:{harmony:5, reputation:1}, result:{en:'The couple understands. They book the corner table for two instead.', zh:'小两口表示理解，改订了角落的双人桌。'} }
  ]},
  { id:'lostChild', title:{en:'A child, separated', zh:'走散的孩子'}, body:{en:'Market day crowds, and a five-year-old crying by your door, holding one shoe. Grandmother is somewhere in the lane.', zh:'赶场天人挤人，一个五岁孩子站在你门口哭，手里攥着一只鞋。奶奶不知在巷子哪一段。'}, choices:[
    { text:{en:'Stop everything, help search (sweets ¥40)', zh:'停下手里的活帮忙找（买糖安抚 ¥40）'}, effects:{money:-40, harmony:6, reputation:4}, result:{en:'Grandmother arrives at a run, scolding and hugging in the same breath.', zh:'奶奶跑着赶来，一边骂一边抱。'} },
    { text:{en:'Announce it and keep serving', zh:'请人广播寻人，照常营业'}, effects:{reputation:2, harmony:2}, result:{en:'Found within the hour. The child waves at your signboard, shoe restored.', zh:'一小时内找到了。孩子穿好鞋，朝你的招牌挥手。'} }
  ]},
  { id:'lateChat', title:{en:'Longmenzhen past closing', zh:'摆龙门阵到深夜'}, body:{en:'It is Old Chen’s seventieth. The neighbours want to stay past closing, cards and stories, nobody watching the clock.', zh:'老陈七十大寿。邻居们想过了打烊时间还坐着，打牌摆龙门阵，没人看钟。'}, choices:[
    { text:{en:'Stay open late (tea and power ¥90)', zh:'陪他们坐到深夜（茶水电费 ¥90）'}, effects:{money:-90, harmony:7, culture:3}, result:{en:'At midnight someone sings, badly and beautifully.', zh:'半夜有人唱起歌，跑调，但动听。'} },
    { text:{en:'Close on time, send a pot with them (¥30)', zh:'按时打烊，送一壶茶带走（¥30）'}, effects:{money:-30, harmony:3}, result:{en:'They carry the pot down the lane like a lantern.', zh:'他们提着茶壶走过巷子，像提着灯笼。'} }
  ]},
  { id:'drainFlood', title:{en:'Water at the door', zh:'门口涨水'}, body:{en:'A downpour, a blocked lane drain, and brown water creeping toward your threshold. Guests are lifting their feet onto chair rungs.', zh:'暴雨，巷口排水堵了，浑水往你门槛边漫。客人们把脚搁上椅子横档。'}, choices:[
    { text:{en:'Pay to clear the drain (¥260)', zh:'请人疏通排水（¥260）'}, effects:{money:-260, reputation:3, harmony:2}, result:{en:'The water retreats. The lane owes you one, and knows it.', zh:'水退了。巷子欠你一个人情，心里有数。'} },
    { text:{en:'Sandbags with the neighbours (¥60)', zh:'和邻居一起搬沙袋（买沙袋 ¥60）'}, effects:{money:-60, harmony:6, reputation:2}, result:{en:'Wet shoes all round, and tea on the house for the sandbag crew.', zh:'人人湿了鞋，搬沙袋的都喝上了免费茶。'} }
  ]}
];

export const STORY_DAYS = {
  3:'singer1', 7:'singer2', 14:'singer3', 21:'singer4',
  4:'teacher1', 10:'teacher2', 17:'teacher3', 24:'teacher4',
  5:'rider1', 11:'rider2', 18:'rider3', 25:'rider4',
  6:'farmer1', 13:'farmer2', 20:'farmer3', 26:'farmer4',
  2:'barber1', 9:'barber2', 16:'barber3', 23:'barber4',
  8:'xiaoman1', 15:'xiaoman2', 22:'xiaoman3', 27:'xiaoman4'
};

export const STORIES = {
  singer1:{arc:'singer',title:{en:'Auntie Luo hums an old aria',zh:'罗姨哼起旧唱段'},body:{en:'Retired Sichuan-opera singer Luo Yufen asks for the courtyard table “where the echo behaves”. She has not sung in public for nine years.',zh:'退休川剧演员罗玉芬想要庭院那张“回声听话”的桌子。她已经九年没在人前唱了。'},choices:[
    {text:{en:'Save her the echoing table',zh:'给她留回声最好的桌'},effects:{culture:4,harmony:3},flag:'singerTable',result:{en:'She only hums. But the whole courtyard listens.',zh:'她只是哼，满院子却都在听。'}},
    {text:{en:'Ask what she used to sing',zh:'问她当年唱什么'},effects:{culture:3,reputation:2},flag:'singerAsked',result:{en:'“Heroines,” she says. “The stubborn ones.”',zh:'“唱旦角，”她说，“最倔的那种。”'}}
  ]},
  singer2:{arc:'singer',title:{en:'A costume in a cloth bag',zh:'布包里的戏服'},body:{en:'Auntie Luo brings a folded costume, repaired so often the patches have become the pattern.',zh:'罗姨带来一身叠好的戏服，补丁太多，反倒成了花纹。'},choices:[
    {text:{en:'Offer the back room to mend it',zh:'腾出里屋给她缝补'},effects:{harmony:4,culture:3},flag:'singerMended',result:{en:'By dusk, gold thread catches the last light.',zh:'黄昏时，金线接住了最后一点光。'}},
    {text:{en:'Suggest a small Sunday sing',zh:'提议周日小唱一场'},effects:{reputation:4,culture:3},flag:'singerSunday',result:{en:'She refuses twice, then asks what time.',zh:'她拒绝了两次，然后问几点开始。'}}
  ]},
  singer3:{arc:'singer',title:{en:'The young accompanist',zh:'年轻的琴师'},body:{en:'A music student has been recording Auntie Luo’s humming from the next table. He asks, too late, if that was rude.',zh:'一个音乐系学生一直在邻桌录罗姨哼唱，录完才想起问这样是否失礼。'},choices:[
    {text:{en:'Introduce them properly',zh:'郑重介绍他们认识'},effects:{culture:6,harmony:3},flag:'singerDuet',result:{en:'He plays one phrase. She corrects it like weather.',zh:'他拉了一句，她像纠正天气一样纠正他。'}},
    {text:{en:'Ask him to delete it',zh:'请他删掉录音'},effects:{harmony:3,reputation:2},flag:'singerPrivacy',result:{en:'Auntie Luo nods. Trust, too, can be an heirloom.',zh:'罗姨点头。信任也可以是传家宝。'}}
  ]},
  singer4:{arc:'singer',title:{en:'One aria, no announcement',zh:'一折戏，不张扬'},body:{en:'On the last market day, Auntie Luo stands, adjusts an invisible sleeve, and looks at you.',zh:'最后一个赶场天，罗姨站起来，理了理并不存在的袖子，看向你。'},choices:[
    {text:{en:'Dim the room and listen',zh:'把灯调暗，静静听'},effects:{culture:10,reputation:6,harmony:5},flag:'singerFinale',result:{en:'Nine years end in one clear note. Nobody reaches for a phone.',zh:'九年沉默，结束在一个清亮的音上。没人拿手机。'}},
    {text:{en:'Keep it between friends',zh:'只唱给朋友们听'},effects:{culture:7,harmony:8},flag:'singerIntimate',result:{en:'Only twelve people hear it. They will all remember where they sat.',zh:'只有十二个人听见，他们都会记得自己坐在哪儿。'}}
  ]},
  teacher1:{arc:'teacher',title:{en:'Teacher Shen’s red pen',zh:'沈老师的红笔'},body:{en:'Retired teacher Shen grades old essays at the quiet table, though nobody assigned them.',zh:'退休的沈老师在静角批改旧作文，尽管没人布置作业。'},choices:[
    {text:{en:'Bring a lamp and fresh tea',zh:'送去台灯和新茶'},effects:{culture:3,harmony:3},flag:'teacherLamp',result:{en:'“Good light,” she says, “is a form of respect.”',zh:'“好光线，”她说，“也是一种尊重。”'}},
    {text:{en:'Ask who the essays are for',zh:'问这些作文是给谁的'},effects:{culture:4},flag:'teacherAsked',result:{en:'“For the children they were,” she says.',zh:'“给当年的孩子们。”她说。'}}
  ]},
  teacher2:{arc:'teacher',title:{en:'A letter with no address',zh:'一封没有地址的信'},body:{en:'Teacher Shen is writing to a student she taught forty years ago. She only remembers the lane, not the number.',zh:'沈老师在给四十年前的学生写信，只记得巷子，不记得门牌。'},choices:[
    {text:{en:'Ask the lane’s elders',zh:'请巷子里的老人打听'},effects:{harmony:5,culture:3},flag:'teacherSearch',result:{en:'Three memories disagree; one of them has a phone number.',zh:'三段记忆对不上，其中一段留着电话号码。'}},
    {text:{en:'Help her write it anyway',zh:'陪她先把信写完'},effects:{culture:5},flag:'teacherLetter',result:{en:'Some letters are delivered by being written.',zh:'有些信，写完就已经送到了。'}}
  ]},
  teacher3:{arc:'teacher',title:{en:'The student returns',zh:'学生回来了'},body:{en:'A grey-haired engineer stands in the doorway holding Teacher Shen’s letter like a ticket stub.',zh:'一位头发花白的工程师站在门口，像攥着票根一样攥着沈老师的信。'},choices:[
    {text:{en:'Seat them by the window',zh:'安排他们坐临窗'},effects:{harmony:6,culture:4},flag:'teacherReunion',result:{en:'Forty years take one pot of tea to cross.',zh:'四十年，一壶茶就跨过去了。'}},
    {text:{en:'Give them the quiet corner',zh:'把静角留给他们'},effects:{harmony:5,culture:5},flag:'teacherQuiet',result:{en:'You hear laughter, then a long, kind silence.',zh:'你听见笑声，然后是很长很温柔的安静。'}}
  ]},
  teacher4:{arc:'teacher',title:{en:'A shelf for the lane',zh:'给巷子留一面书架'},body:{en:'Teacher Shen proposes a free book shelf: take one, leave one, write your name inside.',zh:'沈老师提议设一个免费书架：取一本，留一本，在扉页写下名字。'},choices:[
    {text:{en:'Build it by the counter (¥280)',zh:'在柜台边做书架（¥280）'},effects:{culture:10,harmony:5,money:-280},flag:'teacherShelf',result:{en:'By evening there are eleven books and one pressed ginkgo leaf.',zh:'到晚上，架上有十一本书和一片压平的银杏叶。'}},
    {text:{en:'Start with a bamboo basket',zh:'先从一只竹篮开始'},effects:{culture:7,harmony:4},flag:'teacherBasket',result:{en:'Small shelves, like small kindnesses, get used.',zh:'小书架和小心意一样，总有人用。'}}
  ]},
  rider1:{arc:'rider',title:{en:'Xiao Ma’s twenty minutes',zh:'小马的二十分钟'},body:{en:'Delivery rider Ma Jun has twenty minutes between orders and nowhere warm to sit.',zh:'骑手马骏两单之间有二十分钟，没地方暖和地坐一会儿。'},choices:[
    {text:{en:'Free refill, no hurry (¥35)',zh:'免费续水，不催他（¥35）'},effects:{harmony:4,reputation:2,money:-35},flag:'riderWelcome',result:{en:'He sleeps sitting up for exactly nine minutes.',zh:'他坐着睡了整整九分钟。'}},
    {text:{en:'Charge the usual price (+¥18)',zh:'按正常价收费（+¥18）'},effects:{money:18,harmony:-1},flag:'riderCharged',result:{en:'He pays, smiles, and checks the timer twice.',zh:'他付了钱，笑笑，又看了两次倒计时。'}}
  ]},
  rider2:{arc:'rider',title:{en:'Rain on the helmet',zh:'头盔上的雨'},body:{en:'A storm strands six riders under your awning. The courtyard elders move their chairs without being asked.',zh:'暴雨把六个骑手困在你的屋檐下。庭院里的老人不用招呼，自己挪开了椅子。'},choices:[
    {text:{en:'Hot water for everyone (¥160)',zh:'给所有人添热水（¥160）'},effects:{harmony:7,reputation:3,money:-160},flag:'riderStorm',result:{en:'Steam, wet jackets, and a chess lesson nobody requested.',zh:'热气、湿外套，还有一堂没人报名的象棋课。'}},
    {text:{en:'Keep service moving (+¥90)',zh:'照常营业（+¥90）'},effects:{money:90,harmony:-2},flag:'riderBusiness',result:{en:'Efficient. The awning stays crowded and quiet.',zh:'效率很高。屋檐下挤着人，也安静着。'}}
  ]},
  rider3:{arc:'rider',title:{en:'A photograph of home',zh:'一张家的照片'},body:{en:'Ma Jun shows you his daughter’s drawing: a teahouse with a roof like a hat and a sun in the corner.',zh:'马骏给你看女儿的画：茶馆的屋顶像帽子，角落里有个太阳。'},choices:[
    {text:{en:'Pin it by the counter',zh:'把画贴在柜台边'},effects:{harmony:6,culture:3},flag:'riderDrawing',result:{en:'Regulars start leaving the corner seat for him.',zh:'熟客们开始把角落的座位留给他。'}},
    {text:{en:'Ask him to bring her Sunday',zh:'请他周日带女儿来'},effects:{harmony:5,reputation:3},flag:'riderFamily',result:{en:'She orders seeds like a tiny empress.',zh:'小姑娘点瓜子的样子，像个小女皇。'}}
  ]},
  rider4:{arc:'rider',title:{en:'The riders’ table',zh:'骑手们的桌子'},body:{en:'The riders offer to paint your signboard in exchange for a permanent warm corner and phone charging.',zh:'骑手们提出帮你重漆招牌，换一个固定的暖和角落和充电插座。'},choices:[
    {text:{en:'Shake on it (¥180)',zh:'一言为定（¥180）'},effects:{harmony:10,reputation:6,money:-180},flag:'riderTable',result:{en:'The new sign is not perfect. It is unmistakably yours.',zh:'新招牌不完美，但一眼就是你的。'}},
    {text:{en:'Keep the old sign',zh:'保留旧招牌'},effects:{culture:6,harmony:3},flag:'riderOldSign',result:{en:'Some names should fade at their own speed.',zh:'有些名字，该按自己的速度褪色。'}}
  ]},
  farmer1:{arc:'farmer',title:{en:'Tea from Mengding',zh:'蒙顶来的茶'},body:{en:'Grower He Qiang arrives with mud on his boots and a sample wrapped in newspaper.',zh:'茶农何强靴子带泥，样品包在报纸里。'},choices:[
    {text:{en:'Taste it blind with regulars',zh:'请熟客盲品'},effects:{culture:5,reputation:3},flag:'farmerTasting',result:{en:'The elders argue for an hour. He Qiang glows.',zh:'老人们争了一小时，何强满脸放光。'}},
    {text:{en:'Negotiate hard (+¥180)',zh:'狠狠压价（+¥180）'},effects:{money:180,harmony:-3},flag:'farmerHard',result:{en:'You save money. He stops telling you about the mountain.',zh:'你省了钱，他不再跟你讲山上的事。'}}
  ]},
  farmer2:{arc:'farmer',title:{en:'A dry spring',zh:'干旱的春天'},body:{en:'The mountain is dry. He Qiang can supply half the usual leaf, or all of a lesser picking.',zh:'山上干旱。何强只能供一半好茶，或者全供次一等的采摘。'},choices:[
    {text:{en:'Take half, serve honestly (¥160)',zh:'要一半，诚实待客（¥160）'},effects:{reputation:5,money:-160},flag:'farmerHalf',result:{en:'A smaller menu, poured with a straighter back.',zh:'菜单短了，腰杆却更直了。'}},
    {text:{en:'Take the lesser picking (+¥120)',zh:'要次一等的茶（+¥120）'},effects:{money:120,reputation:-3},flag:'farmerLesser',result:{en:'Most guests do not notice. The ones who do, do.',zh:'多数客人没察觉，察觉的人都记得。'}}
  ]},
  farmer3:{arc:'farmer',title:{en:'His daughter’s question',zh:'他女儿的问题'},body:{en:'He Qiang’s daughter asks why city people pay to sit still. Nobody has a short answer.',zh:'何强的女儿问：城里人为什么花钱坐着不动？没人答得简短。'},choices:[
    {text:{en:'Let the regulars answer',zh:'让熟客们回答'},effects:{culture:7,harmony:4},flag:'farmerQuestion',result:{en:'“Because stillness is where people catch up,” says Teacher Shen.',zh:'“因为人只有停下来，才追得上自己。”沈老师说。'}},
    {text:{en:'Show her the ledger',zh:'给她看账本'},effects:{culture:3,reputation:2},flag:'farmerLedger',result:{en:'She studies it like a map of a country she may inherit.',zh:'她像看地图一样看账本，那是她可能继承的国度。'}}
  ]},
  farmer4:{arc:'farmer',title:{en:'A name on the menu',zh:'菜单上的名字'},body:{en:'He Qiang asks, shyly, whether the menu could say whose hands picked the tea.',zh:'何强有点不好意思地问：菜单上能不能写明这茶是谁采的？'},choices:[
    {text:{en:'Print his name and village',zh:'印上他的名字和村子'},effects:{culture:9,reputation:6,harmony:5},flag:'farmerNamed',result:{en:'Guests start asking for “He Qiang’s cup” by name.',zh:'客人开始点名要“何强那杯”。'}},
    {text:{en:'Keep the menu simple (+¥80)',zh:'菜单保持简洁（+¥80）'},effects:{money:80,culture:-2},flag:'farmerSimple',result:{en:'Clean design. A missed chance to be remembered.',zh:'版面干净，却错过一次被记住的机会。'}}
  ]},
  barber1:{arc:'barber',title:{en:'Zhou’s wobbling stool',zh:'老周的晃凳子'},body:{en:'Barber Zhou has cut hair under the banyan at the lane mouth for forty-one years. This morning his stool wobbles, and the rain is coming.',zh:'剃头匠老周在巷口黄葛树下摆了四十一年摊。今早他的凳子晃得厉害，雨也要来了。'},choices:[
    {text:{en:'Offer him the dry corner under your eaves',zh:'请他到屋檐下的干角落摆摊'},effects:{harmony:4,culture:2},flag:'barberCorner',result:{en:'He sets up by your door. The lane’s haircuts now come with tea steam.',zh:'他在你门口支起摊子。从此巷子理发，伴着茶香。'}},
    {text:{en:'Buy timber and fix the stool (¥60)',zh:'买木料帮他修凳子（¥60）'},effects:{money:-60,harmony:3,reputation:2},flag:'barberStool',result:{en:'He tests it twice, nods once. From Zhou, that is a speech.',zh:'他试了两次，点了一次头。对老周来说，这就是长篇大论。'}}
  ]},
  barber2:{arc:'barber',title:{en:'The call from Shenzhen',zh:'深圳来的电话'},body:{en:'Zhou’s son wants him to retire and move south. Zhou sharpens his razor on the leather strop and says nothing at all.',zh:'老周的儿子想让他退休，去深圳养老。老周在皮带上荡着剃刀，一句话不说。'},choices:[
    {text:{en:'Pour the good tea and just listen',zh:'泡杯好茶，只听他说'},effects:{harmony:5,culture:2},flag:'barberListened',result:{en:'“Forty-one years of heads,” he says. “They’d miss the chair.”',zh:'“四十一年的人头，”他说，“他们会想这把椅子的。”'}},
    {text:{en:'Gently side with the son',zh:'委婉地劝他听儿子的'},effects:{harmony:1,culture:3},flag:'barberAdvised',result:{en:'He smiles into his cup. “You think I’m old too, eh?”',zh:'他对着杯子笑：“你也觉得我老了，是吧？”'}}
  ]},
  barber3:{arc:'barber',title:{en:'Who learns the razor?',zh:'谁来学这把剃刀'},body:{en:'Tang Guo, who delivers parcels on this lane, asks Zhou to teach her the trade. “A girl, barbering?” he says — but his hands stop moving.',zh:'在这条巷子送快递的唐果，想跟老周学手艺。“女娃娃学剃头？”他说，手却停了下来。'},choices:[
    {text:{en:'Clear a table so they can talk it through',zh:'腾张桌子，让他们坐下谈'},effects:{culture:5,harmony:3},flag:'barberApprentice',result:{en:'By evening she is sweeping hair and he is pretending not to supervise.',zh:'到傍晚，她在扫头发，他假装没在盯着。'}},
    {text:{en:'Let them settle it themselves',zh:'让他们自己谈'},effects:{harmony:2,reputation:2},flag:'barberOwnWay',result:{en:'Three days later, a second stool appears by the banyan.',zh:'三天后，黄葛树下多了一把凳子。'}}
  ]},
  barber4:{arc:'barber',title:{en:'The first cut',zh:'第一刀'},body:{en:'Tang Guo’s first proper haircut, and the customer is Zhou himself, seated in your courtyard with a towel round his neck. The whole lane has found a reason to pass by.',zh:'唐果第一次正式上手，客人是老周本人，脖子上围着毛巾，坐在你的庭院里。整条巷子都找了个理由路过。'},choices:[
    {text:{en:'Give them the courtyard, tea free (¥120)',zh:'把庭院让给他们，茶水全免（¥120）'},effects:{money:-120,harmony:8,culture:6},flag:'barberFirstCut',result:{en:'Her hand shakes once, then steadies. Zhou closes his eyes like a man at prayer.',zh:'她的手抖了一下，又稳住了。老周闭着眼，像在祈祷。'}},
    {text:{en:'Serve as usual, watch from the counter',zh:'照常营业，在柜台后看着'},effects:{reputation:4,harmony:4},flag:'barberWatched',result:{en:'Every cup in the room is raised a little when she finishes.',zh:'她收刀时，满屋子的杯子都轻轻举了一下。'}}
  ]},
  xiaoman1:{arc:'xiaoman',title:{en:'A recorder on the table',zh:'桌上的录音笔'},body:{en:'Lin Xiaoman, twenty-eight, quit a Shanghai job and came home. She asks to record the teahouse: kettle, chess pieces, gaiwan lids. “Before it changes,” she says.',zh:'林小满，二十八岁，辞了上海的工作回成都。她想录下茶馆的声音：水壶、棋子、碗盖。“趁它还没变。”她说。'},choices:[
    {text:{en:'Record the room, not people’s words',zh:'可以录屋子，别录人说话的内容'},effects:{culture:5,harmony:2},flag:'xiaomanSounds',result:{en:'She records an hour of steam and porcelain. It sounds like breathing.',zh:'她录了一小时热气与瓷器，听起来像呼吸。'}},
    {text:{en:'Ask the regulars first',zh:'先问过熟客们'},effects:{harmony:5,culture:3},flag:'xiaomanConsent',result:{en:'The elders vote yes, then perform their chess arguments slightly louder.',zh:'老人们投票同意，然后下棋吵得稍微大声了一点。'}}
  ]},
  xiaoman2:{arc:'xiaoman',title:{en:'Rumours of renovation',zh:'改造的风声'},body:{en:'A notice, or half a notice: the lane may be renovated next year. Nobody knows anything. Xiaoman is photographing every shopfront, twice.',zh:'一张通知，或者半张通知：巷子明年可能改造。没人说得清。林小满把每家店面都拍了两遍。'},choices:[
    {text:{en:'Lend her the old photographs to copy',zh:'把老照片借给她翻拍'},effects:{culture:6,harmony:2},flag:'xiaomanPhotos',result:{en:'Your grandfather’s signboard, young again in her camera.',zh:'你爷爷的招牌，在她相机里又年轻了一次。'}},
    {text:{en:'Ask her not to stir up worry yet',zh:'请她先别声张，免得人心惶惶'},effects:{harmony:4,reputation:2},flag:'xiaomanQuiet',result:{en:'She nods and photographs the banyan instead. It is in no hurry either.',zh:'她点头，改拍黄葛树。树也不着急。'}}
  ]},
  xiaoman3:{arc:'xiaoman',title:{en:'Shanghai calls back',zh:'上海的电话'},body:{en:'Her old company offers her job back, at double pay. Xiaoman sits by the window until her tea goes cold, twice.',zh:'老东家请她回去，工资翻倍。林小满坐在临窗，茶凉了两回。'},choices:[
    {text:{en:'Refill her cup and offer no advice',zh:'给她续上热水，什么也不劝'},effects:{harmony:6,culture:3},flag:'xiaomanListened',result:{en:'“You’re the only one not telling me what to do,” she says.',zh:'“只有你不教我该怎么做。”她说。'}},
    {text:{en:'Introduce her to everyone in the lane',zh:'带她认识巷子里的人'},effects:{harmony:4,culture:5},flag:'xiaomanNeighbours',result:{en:'By dusk she has three grandmothers and a standing chess invitation.',zh:'到黄昏，她多了三个奶奶和一个长期棋局邀约。'}}
  ]},
  xiaoman4:{arc:'xiaoman',title:{en:'A postcard made of sound',zh:'声音明信片'},body:{en:'The eve of the gathering. Xiaoman brings a string of photographs and a small speaker: the lane’s year, in faces and kettle-song.',zh:'茶叙前夜。林小满带来一串照片和一个小音箱：巷子这一年，都在面孔与壶声里。'},choices:[
    {text:{en:'Hang it by the window for the gathering',zh:'挂在临窗，茶叙那天放给大家听'},effects:{culture:9,harmony:6,reputation:4},flag:'xiaomanExhibit',result:{en:'People find their own laughter in the recording and go quiet, then laugh again.',zh:'人们在录音里找到自己的笑声，安静下来，又笑出声。'}},
    {text:{en:'Keep it safe until after the gathering',zh:'先收好，茶叙后再说'},effects:{culture:5,harmony:5},flag:'xiaomanKept',result:{en:'“Some things keep,” she says, and helps you polish cups.',zh:'“有些东西放得住。”她说，帮你一起擦杯子。'}}
  ]}
};

export const ENDINGS = [
  { id:'livingRoom', title:{en:'The Lane’s Living Room',zh:'巷子的客厅'}, body:{en:'The teahouse survives not by becoming fashionable, but by becoming necessary. On the last evening, every table is full and nobody is in a hurry to prove it.',zh:'茶馆活下来，不是因为赶上了时髦，而是因为成了必需。最后一个傍晚，每张桌子都满了，却没人急着证明什么。'} },
  { id:'culturalHouse', title:{en:'A Small House of Culture',zh:'小小的文化之家'}, body:{en:'Calligraphy, opera, borrowed books and named tea leaves turn the room into a quiet institution. Students arrive with notebooks; elders arrive with authority.',zh:'字画、川剧、借阅的书和写明采茶人的菜单，让这间屋子成了一所安静的机构。学生带着本子来，老人带着威严来。'} },
  { id:'prosperous', title:{en:'Full Kettles, Full Till',zh:'壶满，柜也满'}, body:{en:'The ledger is healthy, the staff are paid, and the old sign still hangs straight. Prosperity, here, looks like another ordinary morning.',zh:'账本健康，员工按时拿钱，旧招牌还挂得端正。所谓兴旺，在这里就是又一个普通的清晨。'} },
  { id:'fragile', title:{en:'One More Season',zh:'再撑一季'}, body:{en:'The money is thin and the roof still remembers rain. But the regulars leave their cups upside down, which means they intend to return.',zh:'钱还是薄，屋顶还记得雨。可熟客们把杯子倒扣在桌上——那是还会回来的意思。'} },
  { id:'closed', title:{en:'The Last Refill',zh:'最后一续'}, body:{en:'The teahouse cannot continue in this form. On the final day you pour for everyone who ever kept the room warm, and lock the door gently.',zh:'茶馆无法再以这种方式继续。最后一天，你为所有温暖过这间屋子的人添满茶，然后轻轻锁上门。'} }
];
