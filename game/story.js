// Kam Shing: the story. Data only; every function takes the game API `g`.
const M='water',ms=g=>g.stage(M),ended=g=>ms(g)>=100,open=g=>ms(g)>=70&&ms(g)<100;
const adv=(g,q,n)=>{if(g.stage(q)<n)g.setStage(q,n)};
const once=(k,fn)=>g=>{if(!g.flag(k)){g.setFlag(k);fn(g)}};          // effect that can only happen one time
const fresh=(g,k)=>g.flag('t_'+k)!==g.day,tired=k=>g=>g.setFlag('t_'+k,g.day); // a failed try can be repeated next day
const bg=id=>g=>g.bg===id;
const A=(...t)=>t.map((text,i)=>({if:g=>ms(g)===100+i*10,text})); // greetings after repair, mains, sale, closing
const L=(sex,build,height,face,skin,hair,hairC,shirt,sleeves,legs,pants,shoes,outer=0,outerC=0,hat=0,hatC=0,beard=0)=>({sex,build,height,face,skin,hair,hairC,beard,shirt,sleeves,legs,pants,feet:1,shoes,outer,outerC,hat,hatC});

/* ---------- votes for the meeting ---------- */
const ASK={repair:'Will you vote to repair the pump ourselves?',mains:'Will you vote to join the city mains?',sale:'Will you vote to sell the well to Goldwell?'};
const VOTERS=['kwok','leung','tsang','mak','cheung','szeto','fung','chan','lau','lo','siulan','wan','yip','bing'];
const votes=(g,p)=>VOTERS.filter(v=>g.flag('vote_'+v)===p).length+(g.flag('told')&&p!=='sale'?1:0);
const ready={repair:g=>g.has('bearing')&&!!g.flag('fundok'),mains:g=>!!g.flag('formsdone'),sale:g=>g.has('contract')};
// Adds "the meeting" to a person: what they think, and whether they will raise a hand for each plan
const meet=(id,n,view,plans)=>{const o=[];n.topics.push({id:'meeting',label:'the meeting',if:open,node:'mt'});
  for(const[p,{dc,like=60,if:free,yes,no}]of Object.entries(plans)){const k=id+p,easy=g=>g.like(id)>=like||!!free?.(g),un=g=>g.flag('vote_'+id)!==p;
    o.push({text:ASK[p],if:g=>un(g)&&easy(g),to:'mt_'+p});n.nodes['mt_'+p]={text:yes,do:g=>g.setFlag('vote_'+id,p)};
    if(dc){o.push({text:ASK[p],if:g=>un(g)&&!easy(g)&&fresh(g,k),check:{skill:'talk',dc},to:'mt_'+p,fail:'mt_'+p+'_no'});n.nodes['mt_'+p+'_no']={text:no,do:tired(k)}}}
  n.nodes.mt={text:view,options:[...o,{text:'I only wanted your opinion.'}]};return n};
// Adds a one-time present
const gift=(id,n,item,label,text,like=14)=>{n.topics.push({id:'gift',label,if:g=>g.has(item)&&!g.flag('gift_'+id),node:'gift'});n.nodes.gift={text,do:g=>{if(!g.flag('gift_'+id)&&g.take(item)!==false){g.setFlag('gift_'+id);g.addLike(id,like)}}};return n};

/* ---------- items ---------- */
const eat=(id,line)=>g=>{g.take(id);return line};
const items={
  flatkey:{name:'Key to 2nd floor, Lucky Court',desc:'Brass, worn thin. The tag says "YAU" in one hand and "stiff, lift and push" in another.',value:0},
  waterbook:{name:'The water book',desc:'Twenty-six years of pump hours, debts and grudges in Old Yau\'s square handwriting. The last pages are all about one bearing.',value:0,use:()=>'You read a page at random. "Bearing hot again. Told K. Told nobody else. Fook On pipe still open. My doing."'},
  bearing:{name:'Pump bearing',desc:'A steel ring that fits in your palm and weighs as much as a tin of beans. It turns without a sound.',value:0},
  forms:{name:'Water Department forms',desc:'Form 11, in triplicate. It wants one signature from each building and has a box for "other persons on roof".',value:0},
  contract:{name:'Goldwell contract',desc:'Nine pages. The word "forever" is on page seven, in smaller type.',value:0},
  kite:{name:'Ka-yan\'s kite',desc:'Red paper, bamboo spine, a tail made of somebody\'s school tie.',value:0},
  nine:{name:'Number Nine',desc:'A pale racing pigeon in a shoebox with holes. It looks at you the way a landlord does.',value:0},
  cert:{name:'Fung\'s framed certificate',desc:'A diploma under cracked glass, with a crest and a ribbon. The small print rewards patience.',value:0,use:g=>{g.setFlag('sawcert');return 'You tilt it to the light. "Diploma in Dental Care, College of Animal Husbandry. Horses and Cattle, with Merit."'}},
  sonletter:{name:'Letter for Cheung',desc:'Addressed to the night watchman at Fook On House. The envelope has a stamp, but the stamp has no postmark.',value:0,use:g=>{g.setFlag('sawpaper');return 'You do not open it. You do notice that the envelope smells of ink and orange peel, exactly like Szeto\'s desk.'}},
  watch:{name:'Old Yau\'s wristwatch',desc:'Runs eleven minutes fast. The strap has been mended with fishing line.',value:40},
  fusewire:{name:'Card of fuse wire',desc:'Five amps. The cheapest honest thing in the hardware shop.',value:4},
  bandage:{name:'Bandage and splints',desc:'Clean gauze and two flat sticks. Meant for fingers, would do for a wing.',value:6},
  spanner:{name:'Adjustable spanner',desc:'Someone has scratched "NOT A HAMMER" into the handle, and someone has used it as a hammer.',value:18},
  abacus:{name:'Pocket abacus',desc:'You can work faster in your head. People trust the clicking.',value:20},
  teatin:{name:'Tin of good tea',desc:'Smoky black leaves. The sort of thing you carry when you visit someone.',value:14},
  noodles:{name:'Bowl of noodles',desc:'Fish balls, spring onion, too much pepper. You owe Bing the bowl back.',value:5,use:eat('noodles','You eat on your feet like everyone else. For ten minutes nothing in Kam Shing is broken.')},
  cake:{name:'Almond cake',desc:'Dry enough to drink a cup of tea by itself.',value:3,use:eat('cake','It turns to sand, then to butter, then it is gone. There will be crumbs on you until Thursday.')},
  sweets:{name:'Lemon sweets',desc:'A paper twist of hard yellow sweets. The dentist says they are why he can pay his rent.',value:2,use:eat('sweets','Your whole face folds up. Good.')},
  syrup:{name:'Cough syrup',desc:'Loquat and honey. Chan\'s own label, slightly crooked.',value:7,use:eat('syrup','It tastes of fruit and responsibility. Your throat stops arguing with the stairwell air.')},
  birdseed:{name:'Bag of birdseed',desc:'Millet and cracked corn. Every pigeon within three roofs already knows you have it.',value:3},
  radio:{name:'Pocket radio',desc:'Gets one station clearly and two at once badly. Good company for someone who sits at a window.',value:25,use:()=>'A man reads shipping forecasts. Under him, faintly, a woman sings. You give them a minute each.'},
  torch:{name:'Tin torch',desc:'Works if you hit it, stops if you hit it twice.',value:9},
};

/* ---------- quests ---------- */
const quests={
  water:{title:'What the Tap Said',stages:{
    10:'Great-uncle Yau\'s flat is mine, and the tap in it gives a cough of brown air. Kwok, the plumber in the Lucky Court lobby, should know why.',
    20:'Kwok says the tank on the Lucky Court roof ought to be full by this hour. I am to climb up and look, since his knees have retired before he has.',
    30:'The roof tank is ankle-deep. A pipe that is on no plan leaves it and crosses the planks to Fook On House. Follow it over the roofs.',
    40:'Mak, who keeps pigeons on Fook On, saw Old Yau lay that pipe himself. It drops to the fourth floor of Fook On House.',
    50:'Mrs Leung has had Yau\'s free water for eleven years. She says he wrote it all in a water book, and left the book with Szeto, the letter writer, on the third floor of Jade Mansion.',
    60:'The water book says the well pump has been dying for two years, and that Yau\'s secret pipe is part of the reason. The pump is in the covered passage. Go and see it.',
    70:'The pump has weeks left. Repair: a bearing from Tsang (Fook On, floor 2) and the fund that Lo keeps (Lucky Court, floor 4). Mains: the Department woman on the Jade Mansion roof. Sell: the Goldwell man in the Jade Mansion lobby. Or shut Yau\'s pipe and leave Fook On dry. Miss Ng in the square can call a meeting.',
    80:'The meeting is called. I should win a few hands first, then tell Miss Ng in the square what I am putting to the room.',
    100:'We voted to mend the pump ourselves. It runs. So does the rota, more or less.',
    110:'We voted for the mains. Kam Shing has a pipe, a meter and, for the first time, an address.',
    120:'We sold the well to Goldwell. The water comes by truck, and the money came by envelope.',
    130:'We shut Yau\'s pipe. Two buildings have water. Fook On House carries buckets.'},
    done:[100,110,120,130],where:{10:'lobbyA',20:'roofA',30:'roofB',40:'B4',50:'C3',60:'passage',70:'square',80:'square'}},
  kite:{title:'Above the Wires',stages:{
    10:'Ka-yan\'s red kite is caught on an aerial on the Jade Mansion roof. Climb for it, borrow a pole from Mak the pigeon keeper, or buy Ka-yan another.',
    20:'I have the kite, minus some dignity. Take it back to Ka-yan on the Lucky Court roof.',
    30:'The kite is back in the air, and Ka-yan is pretending not to be pleased.',
    40:'I paid for a new kite. The old one can stay up there as a flag.'},done:[30,40],where:{10:'roofC',20:'roofA'}},
  nine:{title:'Number Nine',stages:{
    10:'Mak\'s best pigeon, Number Nine, did not come home. A pale bird would be noticed. Cheung in the Fook On lobby watches everything, when awake.',
    20:'Number Nine is on the third floor of Lucky Court, in a basket under Yip Lai-fong\'s sewing table, with a hurt wing and a doting nurse.',
    30:'I have Number Nine in a shoebox. Mak is on the Fook On roof.',
    40:'Number Nine is home and strutting.',
    50:'Number Nine stays with Yip. Mak climbs down to visit on Sundays, and brings his own seed.'},done:[40,50],where:{10:'lobbyB',20:'A3',30:'roofB'}},
  cert:{title:'A Dentist on Paper',stages:{
    10:'Fung the dentist pawned his framed certificate, and the ticket has run out. Siu-lan at the pawnshop still has it in the window.',
    20:'I have the certificate. I should read it before I hand it back to Fung. Szeto, on the third floor of Jade Mansion, knows about letters to officials.',
    30:'Fung hung his certificate too high to read. Everybody is happy, provided nobody owns a ladder.',
    40:'Szeto wrote an honest letter to the dental board. Fung will sit the examination. He is terrified, and he is studying.'},done:[30,40],where:{10:'pawn',20:'clinic'}},
  letters:{title:'News from the Son',stages:{
    10:'Szeto asked me to carry a letter to Cheung, the night watchman in the Fook On lobby. It is from Cheung\'s son.',
    20:'Cheung\'s son asked after a bad knee that Cheung has only ever mentioned to Szeto. Go back to Szeto and ask about it.',
    30:'Szeto has been writing the son\'s letters. The real ones came back unopened. I can tell Cheung, keep quiet, or find the son. Bing at the noodle cart feeds half the bus depot, and may know him.',
    40:'I told Cheung the truth. He thanked me, and did not look at me while he did it.',
    50:'I left it alone. The letters go on, and so does Cheung.',
    60:'A true letter reached Cheung\'s son at the bus depot, and a true answer came back. It was four lines long. Cheung has read it to everyone.'},done:[40,50,60],where:{10:'lobbyB',20:'C3',30:'cart'}},
  fund:{title:'The Pump Fund',stages:{
    10:'Every flat has paid into the pump fund for years. Lo, on the fourth floor of Lucky Court, does not want to open the tin. Find out why.',
    20:'Lo lent the fund out: 150 to Lau for the tea house boiler, 300 to Mrs Leung (Fook On, floor 4) for a fish-ball machine. Get it back, or get Lo to own up.',
    30:'One of the two loans is settled. The other is still out, with Lau at the tea house or Mrs Leung on floor 4 of Fook On.',
    40:'Both loans are back in the tin. Lo counted it twice, and then sat down.',
    50:'It is all in the open. Lo had a bad evening, and the debtors were pledging money before anyone asked them.'},done:[40,50],where:{10:'A4',20:'tea',30:g=>g.flag('c_lau')?'B4':'tea'}},
  lights:{title:'Third Floor Dark',stages:{
    10:'The stair lights in Fook On House go out every night. Cheung wants someone to look at the fuse box in the lobby.',
    20:'The stair circuit also feeds Tsang\'s lathe on the second floor. Fit a separate fuse with a card of wire, or talk to Tsang.',
    30:'The lathe has its own fuse now. The stairs stay lit, which has revealed how badly they need painting.',
    40:'Tsang has agreed to cut steel by day. The stairs stay lit, and the neighbours sleep.'},done:[30,40],where:{10:'lobbyB',20:'B2'}},
};
const collected=(g,who)=>{g.setFlag('c_'+who);if(g.stage('fund')>=40)return;
  if(g.flag('c_lau')&&g.flag('c_leung')){g.setStage('fund',40);g.setFlag('fundok');g.addLike('lo',15)}else adv(g,'fund',30)};
const finish=g=>{if(g.flag('signB')&&g.flag('signC'))g.setFlag('formsdone')};
const signB=g=>{g.setFlag('signB');finish(g)},signC=g=>{g.setFlag('signC');finish(g)};

/* ---------- people ---------- */
const npcs={};

npcs.kwok=gift('kwok',meet('kwok',{name:'Kwok Shun-fat',job:'Plumber',place:'lobbyA',slot:0,look:L(.05,2.2,1,1,3,2,5,9,1,1,3,3,0,0,3,11),
  greet:[...A('Hear that? No, you don\'t. That is a pump with a good bearing. That is what nothing sounds like.','The Department sent me a badge. "Approved Contractor." Thirty years I have been doing this unapproved.','No pump, no pipes, no plumber. I am learning to drive a truck. Badly.','Two buildings full, one dry. It works. I wish it felt like something that works.'),
    {if:g=>g.like('kwok')<35,text:'You again. Say it and go, I have a joint to seal.'},
    {if:g=>ms(g)<=10,text:'You\'ll be Old Yau\'s relative. Same way of looking at a tap, as if it owes you money. I\'m Kwok. I fix pipes.'},
    {if:g=>ms(g)===20,text:'Been up to the tank yet? I would go myself, but my knees and I have an agreement.'},
    {if:g=>ms(g)>=60,text:'So you\'ve read the book. Then you know what I know. Ask, and I\'ll try not to look at the floor.'},
    {text:'Mind the bucket. It isn\'t mine, I just respect it.'}],
  topics:[{id:'water',label:'the water',node:'water'},{id:'yau',label:'Old Yau',node:'yau'},{id:'lucky',label:'Lucky Court',node:'lucky'},{id:'work',label:'work',node:'work'},
    {id:'pipe',label:'the extra pipe',if:g=>ms(g)>=30&&!ended(g),node:'pipe'},{id:'bearing',label:'the bearing',if:g=>ms(g)>=60&&!ended(g),node:'bearing'}],
  nodes:{
    water:{text:g=>ended(g)?'Settled, for my lifetime at least. Water is never settled for longer than that.':ms(g)>=60?'One pump, one well, three tanks. When she stops, two thousand people learn what they weigh in buckets.':ms(g)>10?'The pump in the passage lifts it from the well to the roof, and it falls to you from there. If your tap is dry, start at the top.':'Your tap coughs? Everyone\'s does. It\'ll be the washers. (He thinks about it.) It might not be the washers. The pump fills the roof tank by four, the tank feeds the taps, and it is past four. So either the tank is empty, or it is full and I am a fool.',
      options:[{text:'Which is it?',if:g=>ms(g)<=10,to:'up'},{text:'I pull cable for a living. I could bleed the line for you.',if:g=>ms(g)<=10&&g.bg==='electrician',to:'up2'},{text:'I see.',if:g=>ms(g)>10}]},
    up:{text:'I have not looked, because it is all stairs, and I counted them last time. Go up to the Lucky Court roof and lift the lid of the big tank. Then come and tell me I am a fool, or don\'t.',do:g=>adv(g,M,20)},
    up2:{text:'Pipes are worse than cable. Wire doesn\'t leak on you out of spite. But I like the offer. Go up and look in the roof tank first, and take this card of fuse wire, somebody left it in my box.',do:g=>{adv(g,M,20);once('kwokwire',g=>{g.give('fusewire');g.addLike('kwok',8)})(g)}},
    yau:{text:g=>ms(g)>=60?'He told me the bearing was going. Two years ago. I said I\'d get to it. Then he stopped telling me, and I decided that meant it was better.':'He kept the pump twenty-six years. Oiled it, listened to it, wrote it down. Never once let me touch it without standing behind me, breathing.',
      options:[{text:'You could have said something sooner.',if:g=>ms(g)>=60&&!g.flag('kwoktalk'),to:'yau2'},{text:'He sounds difficult.',if:g=>ms(g)<60,to:'yau3'},{text:'Thank you.'}]},
    yau2:{text:'I could have. I didn\'t want to be the man who let the water stop. So I became him slowly instead. If you put a repair to the meeting, you have my hands, and I will say all this out loud.',do:once('kwoktalk',g=>g.addLike('kwok',12))},
    yau3:{text:'He was. He once sent back a bowl of noodles for being "approximate". It rained at his funeral, and I thought, he\'d want to know which roof that was landing on.'},
    lucky:{text:'Built for four floors of people. The extra ones are a rumour that got plastered. Your flat is on two, the seamstress is above you on three, Lo and his ledgers are on four, and then it\'s sky.'},
    work:{text:'I had an apprentice. Then he found out about bus conductors, who get a hat. If you can turn a spanner, I could show you some things.',options:[{text:'Show me now.',if:g=>!g.flag('kwoktrain')&&ms(g)>=20,to:'train'},{text:'Another time.'}]},
    train:{text:'"Righty tighty" is for children. Feel for the point where the thread starts to complain, and stop just before. There. You have now learned two years of my youth in ten minutes.',do:once('kwoktrain',g=>g.train('craft',1))},
    pipe:{text:g=>ms(g)>=50?'So it goes to Mrs Leung. Eleven years I have been blaming the washers.':'What pipe? There is no pipe over to Fook On. (He draws the plan on the wall with a wet finger, looks at it, and stops.) Follow it. I want to know who has been making me look stupid.'},
    bearing:{text:g=>g.has('bearing')?'Let me hold it. Oh, that is lovely. That is better than the one the factory put in.':'Tsang on the second floor of Fook On can turn one on a lathe, if you ask properly. Wan at the hardware shop has an old one that he thinks is an antique. It needs to be right to a hair. The rest is two hours and bad language.'},
  }},'I\'ll be there, at the back, near the door. A plumber always knows where the door is.',{
    repair:{if:()=>true,yes:'You don\'t have to ask that. My hand is up already, you just can\'t see it under the pipe.'}}),
  'teatin','(Give him a tin of good tea)','For me? What\'s broken? Nothing\'s broken? (He turns the tin round, looking for the catch.) Well. I shall have to be nice about you now, and I\'d got the other thing all prepared.');

npcs.yip=meet('yip',{name:'Yip Lai-fong',job:'Seamstress',place:'A3',slot:0,look:L(.95,.8,.97,5,2,6,1,10,1,1,3,3),
  greet:[...A('I can rinse cloth whenever I want. You cannot imagine. I have started doing whites.','They put a meter on my wall. I put a curtain on the meter.','Envelope money came. I counted it, then I looked at rooms with windows. I am still only looking.','Your floor and mine are lucky ones. I try to say it quietly.'),
    {if:g=>g.stage('nine')===50,text:'Shh, he\'s asleep. He snores. Mak says pigeons do not snore, and Mak is wrong.'},
    {if:g=>g.like('yip')>=65,text:'Come in, move the trousers, sit. You are the only visitor who doesn\'t want something hemmed.'},
    {text:'If it\'s about the noise, I stop at eleven. If it\'s about collars, talk while I work.'}],
  topics:[{id:'work',label:'work',node:'work'},{id:'yau',label:'Old Yau',node:'yau'},{id:'bird',label:'the pale pigeon',if:g=>g.stage('nine')>=10&&g.stage('nine')<30,node:'bird'},{id:'birdgone',label:'Number Nine',if:g=>g.stage('nine')>=40,node:'birdgone'},{id:'water',label:'the water',node:'water'},{id:'window',label:'your window',node:'window'}],
  nodes:{
    work:{text:'Four hundred collars a week, paid by the hundred, so the last one is always the worst sewn. If you buy a shirt in town and the collar sits badly, I was tired. I\'m sorry.',options:[{text:'I can turn collars for an hour, if it helps.',if:g=>g.flag('work_yip')!==g.day,check:{skill:'craft',dc:3},to:'w1',fail:'w2'},{text:'I\'ll look out for it.'}]},
    w1:{text:'Straight, straight, straight, good heavens, straight. Take this, it\'s a fair share.',do:g=>{g.setFlag('work_yip',g.day);g.earn(18);g.addLike('yip',3)}},
    w2:{text:'That one is a sleeve now. Never mind. Take a few coins for the company, and leave the scissors where they are.',do:g=>{g.setFlag('work_yip',g.day);g.earn(6)}},
    yau:{text:'He lived under me for nineteen years, and knocked on his ceiling with a broom every night at eleven. I hated it. Now I stop at eleven anyway, and nobody knocks, and I sit here.'},
    bird:{text:g=>g.stage('nine')<20?'What pigeon? (Something under the table says "croo".) That is the machine. (It says it again.) All right. He fell past the window and landed in my trousers. The pile, not the pair.':'His wing was bent. He eats from my hand, and he\'s heard my whole life story and not interrupted once.',do:g=>adv(g,'nine',20),
      options:[{text:'He belongs to Mak, on the Fook On roof. He\'s been searching.',check:{skill:'talk',dc:4},if:g=>fresh(g,'yipbird'),to:'give',fail:'keep'},{text:'Let me dress that wing properly first. (Use a bandage)',if:g=>g.has('bandage'),to:'splint'},{text:'I trained on a ward. That wing is nearly healed, he needs to fly on it.',if:bg('nurse'),to:'give'},{text:'You should keep him. I\'ll speak to Mak.',to:'speak'},{text:'I\'ll come back.'}]},
    give:{text:'I know he has a ring on his leg. I can read a ring. (She lines a shoebox with collar scraps, good ones.) Tell the man he likes rice. Tell him he likes to be talked to.',do:g=>{if(!g.has('nine'))g.give('nine');adv(g,'nine',30);g.addLike('yip',2)}},
    keep:{text:'He\'s not strong enough. Bring something for the wing, from the pharmacy, and we\'ll talk. (She has put her foot between you and the basket.)',do:tired('yipbird')},
    splint:{text:'You have careful hands. (The pigeon bites you once, for form.) All right. A bird shouldn\'t live under a table. I shouldn\'t either, but one thing at a time. Take him.',do:g=>{if(g.take('bandage')!==false){g.give('nine');adv(g,'nine',30);g.addLike('yip',12)}}},
    speak:{text:'You would do that? He\'ll say no. Men with ladders always say no. But ask him. Say I have been giving him the good rice.',do:once('yipkeep',g=>g.addLike('yip',6))},
    birdgone:{text:g=>g.stage('nine')===50?'Mak comes on Sundays. He brings seed, and complains about my stairs. Last week he brought two cups.':'He flew past the window on Tuesday. He didn\'t stop. He did tilt.'},
    water:{text:g=>ended(g)?'It comes, or somebody brings it. I only ever wanted to know which.':'I steam collars, so I need a kettle an hour. When the tap stops I buy from the carriers, and there goes the ninth hour of the day. I work ten.'},
    window:{text:'It faces a wall. But the wall belongs to a kitchen, and at six they fry garlic. I consider that a view.'},
  }},'Who watches my machine while I sit at a meeting? But I\'ll come. I want to hear what it costs.',{
    sale:{dc:3,yes:'If they pay each flat, I could rent a room with a window. I\'m not ashamed of wanting that. Yes.',no:'Sell, and then what do I steam with? You haven\'t thought about steam.'},
    repair:{dc:4,if:g=>g.stage('nine')===50,yes:'You\'re careful with things. I\'ve seen worse reasons to vote. Fine. Yes.',no:'Repaired by whom? The man who has been "coming Thursday" since spring?'}});

npcs.lo=gift('lo',meet('lo',{name:'Lo Chi-man',job:'Retired accountant',place:'A4',slot:0,look:L(.1,.6,.98,2,1,1,5,0,1,1,2,3,1,2),
  greet:[...A('The fund has a committee now. Three keys. I have one of them. I check it daily, for signs of forgiveness.','A water bill! Itemised! I have framed the first one.','I processed two hundred and six envelopes, and not one error. Nobody thanked me. I don\'t think they wanted to be thanked for taking them, either.','We balanced it by removing Fook On from the page. I have done that with numbers. I had not done it with people.'),
    {if:g=>g.stage('fund')===50,text:'Oh, it\'s you. Sit down. It turns out one can survive everybody knowing.'},
    {if:g=>g.stage('fund')===20||g.stage('fund')===30,text:'Any news of the, ah. Is the door shut? Any news of the money?'},
    {text:'Yes? If it is about a receipt, I have it. If it is about anything else, I probably have a receipt for that too.'}],
  topics:[{id:'fund',label:'the pump fund',if:g=>ms(g)>=60&&g.stage('fund')<40,node:'fund'},{id:'lucky',label:'Lucky Court',node:'lucky'},{id:'yau',label:'Old Yau',node:'yau'},{id:'water',label:'the water',node:'water'},{id:'numbers',label:'numbers',node:'numbers'}],
  nodes:{
    fund:{text:g=>g.stage('fund')<20?'The fund is in excellent order. There is a tin. The tin is in a cupboard. The cupboard is, at present, stuck.':g.stage('fund')===30?'One of them has paid! I heard the coins from the landing. I did not run, but I was brisk. One more.':'A hundred and fifty in the tin. A hundred and fifty with Lau, for her boiler. Three hundred with Mrs Leung, for a machine that makes balls out of fish. I charged no interest. I thought of that as kindness. It was also a way not to write it down.',do:g=>adv(g,'fund',10),
      options:[{text:'Let us do the sum together. How many flats, how many months?',if:g=>g.stage('fund')<20&&g.bg==='clerk',to:'admit'},{text:'You keep looking at the cupboard.',if:g=>g.stage('fund')<20&&fresh(g,'lo'),check:{skill:'wits',dc:3},to:'admit',fail:'stuck'},{text:'Old Yau\'s book says there should be 600. (Show the water book)',if:g=>g.stage('fund')<20&&g.has('waterbook'),to:'admit'},
        {text:'Tell the meeting yourself, before someone else does.',if:g=>g.stage('fund')>=20&&fresh(g,'lo2'),check:{skill:'talk',dc:4},to:'confess',fail:'nope'},{text:'Then I will tell them.',if:g=>g.stage('fund')>=20,to:'expose'},{text:'I\'ll see what I can collect.',if:g=>g.stage('fund')>=20},{text:'I\'ll come back.',if:g=>g.stage('fund')<20}]},
    stuck:{text:'It is the damp. Wood swells. (He has started dusting a clean shelf.) Perhaps next year.',do:tired('lo')},
    admit:{text:'Ah. (He sits down on a stack of old ledgers.) I lent it. People came up here and asked, and they were embarrassed, and I am very bad at embarrassed people. Lau had a dead boiler. Mrs Leung had a plan. Four hundred and fifty is out, and I don\'t know how to ask for it.',do:g=>adv(g,'fund',20)},
    confess:{text:'Stand up. In front of Miss Ng. (He takes his glasses off, cleans them, and puts them on as though going to sea.) Very well. I would rather be a fool than a thief, and I have been letting it look like the other one.',do:g=>{adv(g,'fund',50);g.setFlag('fundok');g.addLike('lo',10)}},
    nope:{text:'I can\'t. I taught half that room long division. Collect it, please, or give me a night to think.',do:tired('lo2')},
    expose:{text:'I see. (You tell the lobby first, and by the second landing it is telling itself. Lau pledges before supper. Mrs Leung sends a boy with cash and no message. Lo closes his door with great care.)',do:g=>{adv(g,'fund',50);g.setFlag('fundok');g.setFlag('loexposed');g.addLike('lo',-25);g.addLike('lau',-8);g.addLike('leung',-8)}},
    lucky:{text:'I do the accounts for the building. Officially it has twenty-two flats. I collect for thirty-one. The difference lives on what was once a balcony.'},
    yau:{text:'We played chess on Fridays for fourteen years, and he never told me his first name. I saw it on the funeral card, and thought there had been a mistake.'},
    water:{text:g=>ms(g)>=60?'The arithmetic is simple. One building\'s worth of water was leaving without being counted. A pump doesn\'t know that it is being generous. It only knows that it is working twice.':'I pay for forty litres a day and receive thirty-one. I have a graph. Nobody has ever asked to see the graph.',options:[{text:'I\'d like to see the graph.',if:g=>!g.flag('graph'),to:'graph'},{text:'Another day.'}]},
    graph:{text:'(It is in four colours.) You see the dips? Every weekday at five in the morning, someone draws a great deal of water, quickly. A person doesn\'t wash at that speed. A business does.',do:once('graph',g=>g.addLike('lo',10))},
    numbers:{text:'People say numbers are cold. Numbers are the only thing in this building that has never asked me for a loan.',options:[{text:'Show me how you check a ledger.',if:g=>!g.flag('lotrain')&&g.like('lo')>=58,to:'train'},{text:'Fair.'}]},
    train:{text:'Read it backwards. When you read forwards, you see what you expect. Backwards, each figure must stand up alone. It works on people as well, though they object.',do:once('lotrain',g=>g.train('wits',1))},
  }},'I shall bring the ledger. I may sit on it.',{
    repair:{dc:4,if:g=>g.stage('fund')>=40&&!g.flag('loexposed'),yes:'You could have ruined me, and you were decent about it. Yes. Put my name first, it is only fair.',no:'With what money? No, don\'t answer. Please don\'t answer.'},
    sale:{dc:3,yes:'A sale closes the account. Everything comes to zero. You have no idea how restful that sounds. Yes.',no:'I read page seven. "Forever" is not a figure I can enter.'}}),
  'teatin','(Give him a tin of good tea)','Tea. I should note it down. "Received, one tin, reason unknown." (He writes it down.) Is there a reason? No? How extraordinary. Sit.');

npcs.kayan=gift('kayan',{name:'Fung Ka-yan',job:'Student',place:'roofA',slot:0,look:L(.9,.2,.94,4,2,7,0,6,0,0,9,3),
  greet:[...A('I named the pump. I\'m not telling you what. It\'s rude to Mr Kwok.','A man came to paint a number on our roof. I helped. There\'s a thumbprint in the 4, that\'s me.','The trucks come at six. I can do the horn perfectly now. Nobody likes it.','I carried nine buckets for people in Fook On. My arms are longer. Measure them.'),
    {if:g=>g.stage('kite')===30,text:'Watch this. No, don\'t watch, you\'ll put it off.'},
    {if:g=>g.stage('kite')===10,text:'It\'s still up there. I can see it from here. It can probably see me.'},
    {if:g=>ms(g)===20,text:'If you\'re here for the tank, it\'s the big round thing. If you\'re here to tell me to come down, everyone\'s already tried.'},
    {text:'You walk loudly. I heard you from the third floor.'}],
  topics:[{id:'kite',label:'the kite',if:g=>g.stage('kite')<20,node:'kite'},{id:'kiteback',label:'(Hold out the kite)',if:g=>g.stage('kite')===20&&g.has('kite'),node:'kiteback'},{id:'night',label:'what you see from up here',node:'night'},{id:'school',label:'school',node:'school'},{id:'planks',label:'the planks',node:'planks'},{id:'dad',label:'your father',node:'dad'}],
  nodes:{
    kite:{text:'My red one. The wind changed, and it wrapped round the aerial on Jade Mansion. A man there gets bad reception now, and says it\'s me. It is me. But not on purpose.',do:g=>adv(g,'kite',10),
      options:[{text:'I\'ll go over and get it.',to:'kite1'},{text:'Here is 15. Buy a new one.',if:g=>g.money>=15,to:'newkite'},{text:'Good luck with that.'}]},
    kite1:{text:'Planks to Fook On, then the long one to Jade Mansion. Mak keeps a net pole by his birds, if you\'re a bad climber. You look like you might be a medium climber.'},
    newkite:{text:'Fifteen? A kite is nine. (A short struggle takes place.) I\'ll bring you the change. In sweets. And I\'ll tell you something free. The Goldwell man comes at night and measures our well, with a string. Four times now.',do:g=>{if(g.pay(15)){adv(g,'kite',40);g.give('sweets');g.addLike('kayan',10);g.setFlag('saw')}}},
    kiteback:{text:'You got it! There\'s a hole. That\'s fine, holes are for wind. Right, I owe you, so I\'ll tell you something good. The Goldwell man comes at night with a string and a lead weight, and measures our well. Four times. You don\'t measure a thing four times if you think it\'s worthless.',do:g=>{if(g.take('kite')!==false){adv(g,'kite',30);g.setFlag('saw');g.addLike('kayan',20)}}},
    night:{text:g=>g.flag('saw')?'The Goldwell man, the string, the weight. I drew him in my maths book. It\'s a good likeness, it\'s got the shoes.':'Everything. Who\'s frying what. Who\'s crying. Who says they\'re at work, and is on the next roof with a radio. I don\'t tell. Well, I tell for kites.'},
    school:{text:'Miss Ng says I could go to the big school outside if I sat still for one hour. I timed it. My best is forty minutes.',options:[{text:'What is hard about the last twenty?',to:'school2'},{text:'Forty is good.'}]},
    school2:{text:'You start hearing the pipes. Ours goes tock, tock, then there\'s a gap. The gap\'s been getting longer. Nobody believes me, but it\'s in my maths book too.',do:once('gap',g=>g.addLike('kayan',5))},
    planks:{text:'Don\'t look at your feet, look at where you\'re going to be. Then be there.',options:[{text:'Teach me.',if:g=>!g.flag('kitetrain')&&g.stage('kite')>=30,to:'train'},{text:'I\'ll manage.'}]},
    train:{text:'(An hour later you have crossed eleven times, and have stopped holding your breath.) See? It\'s just a floor that\'s shy.',do:once('kitetrain',g=>g.train('nimble',1))},
    dad:{text:g=>g.stage('cert')===40?'He\'s got an exam. A real one. I test him at breakfast. He can\'t sit still for an hour either.':'He does teeth, down in the clinic. He\'s good, he hums so you don\'t hear the drill. He gets funny when people ask where he studied.'},
  }},'sweets','(Give Ka-yan the lemon sweets)','Dad says these are poison. (One is already in.) (Two. Three.) He\'s right, I can\'t feel my ears.',10);

npcs.cheung=gift('cheung',meet('cheung',{name:'Cheung Bun',job:'Night watchman',place:'lobbyB',slot:0,look:L(.08,2.6,1.03,3,3,1,4,2,1,1,3,3,2,3,3,3),
  greet:[...A('Quiet night. No drip. I had got used to that drip, I counted by it. Now I have to buy a clock.','They wrote "Fook On House" on a government envelope. Spelled right. I\'ve kept it.','People are packing. You watch a door for nineteen years, and you never think it is the going out you should count.','Ninety-one buckets up these stairs today. I counted. I carried six. I am not saying it at you. I\'m just saying it.'),
    {if:g=>g.stage('letters')===60,text:'He came! He stood right there where you\'re standing, in his bus hat. He\'s got fat. He looks wonderful.'},
    {if:g=>g.stage('letters')===40,text:'Evening. (He nods. It is a real nod, but it takes him a moment.)'},
    {if:g=>g.stage('lights')>=30,text:'Look at that. Light on every landing. I\'ve had three complaints about the state of the walls.'},
    {text:'Who goes there? Sorry. I was resting my eyes. One at a time, I do them in shifts.'}],
  topics:[{id:'lights',label:'the stair lights',if:g=>g.stage('lights')<30,node:'lights'},{id:'letter',label:'(Give him the letter)',if:g=>g.stage('letters')===10&&g.has('sonletter'),node:'letter'},{id:'son',label:'your son',if:g=>g.stage('letters')>=20,node:'son'},{id:'pigeon',label:'a pale pigeon',if:g=>g.stage('nine')===10,node:'pigeon'},{id:'form',label:'a signature',if:g=>g.has('forms')&&!g.flag('signB'),node:'form'},{id:'fookon',label:'Fook On House',node:'fookon'},{id:'water',label:'the water',node:'water'},{id:'work',label:'work',node:'work'}],
  nodes:{
    lights:{text:g=>g.stage('lights')>=20?'Tsang\'s lathe! And him so polite on the stairs. Well, sort it how you like, only gently. He made my door hinge.':'Every night, about nine, click, dark. From the second floor to the top. Mrs Leung\'s people come down before dawn with trays of fish balls on their heads. One day there will be an accident, and it\'ll be delicious, but it\'ll be an accident.',do:g=>adv(g,'lights',10),options:[{text:'I\'ll look at the fuse box.'}]},
    letter:{text:'From the boy? Read it to me, my glasses are for distance. (You read. The son is well, the work is steady, and he asks if the knee is any better in the damp.) He asked about the knee! Now, how did he know about the knee? I never like to write it. I only ever told Szeto.',do:g=>{if(g.take('sonletter')!==false){adv(g,'letters',20);g.addLike('cheung',8)}},options:[{text:'Perhaps he guessed.'},{text:'(Say nothing. You recognised the smell of that ink.)',if:g=>g.flag('sawpaper')}]},
    son:{text:g=>g.stage('letters')===60?'He drives the number eleven. He\'d thought I was angry. I\'d thought he was. Six years, and we were both just sitting there, being thought about.':g.stage('letters')===40?'I think I knew. Szeto uses longer words than my boy. But I\'d wait for the post all the same, you know. It was something to wait for.':'He went over the road to work, six years ago. We\'d had words. I don\'t remember the words. He writes every month now, lovely letters.',
      options:[{text:'Cheung, the letters are from Szeto. Your real ones came back.',if:g=>g.stage('letters')===30,to:'truth'},{text:'He sounds like a good son. (Say nothing, for good.)',if:g=>g.stage('letters')===30,to:'quiet'},{text:'I\'ll let you get on.'}]},
    truth:{text:'(He folds the letter along the old folds, and puts it in his coat.) All of them? No, don\'t say. All of them. Thank you. It can\'t have been a nice thing to carry up the road. Tell Szeto I\'m not angry. Tell Szeto next week.',do:g=>{adv(g,'letters',40);g.addLike('cheung',-4);g.addLike('szeto',-8)}},
    quiet:{text:'He is, isn\'t he? I\'ve got them all in a biscuit tin. Forty-one letters. If this place ever burns down, I\'m to save the residents, then the tin.',do:g=>{adv(g,'letters',50);g.addLike('cheung',5);g.addLike('szeto',10)}},
    pigeon:{text:'White-ish, fat, a look on its face? It went past like a dropped plate, and in at a third-floor window over at Lucky Court. The one with the sewing machine. I made a note. I note everything, between naps.'},
    form:{text:'My name, for the whole of Fook On House? On a government paper? (He straightens his coat.) I\'ve signed for parcels. What does it do?',options:[{text:'It asks the Department for a mains pipe. Nothing more.',check:{skill:'talk',dc:2},if:g=>fresh(g,'form'),to:'form1',fail:'form2'},{text:'It says you\'ve watched this door for nineteen years, and you\'d like it to have water behind it.',if:g=>g.like('cheung')>=55,to:'form1'},{text:'Ten dollars for your trouble.',if:g=>g.money>=10,to:'form3'},{text:'Never mind for now.'}]},
    form1:{text:'Cheung. Bun. (It takes him a full minute, and it is beautiful.) There. Fook On House is in favour, unless someone on four objects, and they can come and wake me.',do:signB},
    form2:{text:'"Nothing more," the man said, about the army. Let me sleep on it. Ask tomorrow.',do:tired('form')},
    form3:{text:'I\'d have done it for nothing if you\'d waited. But I\'ll take it, there\'s a hole in my shoe with my name on it. (He signs. It is beautiful.)',do:g=>{if(g.pay(10))signB(g)}},
    fookon:{text:'One door, and me. Tsang on two makes things out of metal. Mrs Leung on four makes things out of fish. Between the two smells you always know which landing you\'re on, even in the dark. Which it often is.'},
    water:{text:g=>ended(g)?'I listen at the pipes on my round. I couldn\'t tell you what for. It\'s manners.':'Funny thing. We\'re the furthest from the pump, and Mrs Leung on four never runs dry. Floors one to three do. I said so to Old Yau once, and he gave me a cake and talked about birds.'},
    work:{text:'You sit, you watch, you greet. In nineteen years I have caught one burglar. He\'d got the wrong building, and was very upset. We had tea.'},
  }},'I\'ll have to sit near the front or I\'ll go off. No offence to anyone\'s speech.',{
    mains:{dc:3,yes:'A pipe with a stamp on it, that comes to our door first for once? Yes. I\'ll stay awake for that.',no:'The Department came in \'71. They measured everything, and then we never saw the tape measure again. No.'},
    repair:{dc:4,if:g=>g.stage('lights')>=30,yes:'You said you\'d fix the lights, and there are lights. That\'s all I need to know about a person. Yes.',no:'I\'ve heard "we\'ll fix it ourselves" from right here, in the dark, with a candle.'}}),
  'teatin','(Give him a tin of good tea)','That\'ll keep both eyes open at once. I\'ll have it at three. Three\'s the long one.');

npcs.tsang=meet('tsang',{name:'Tsang Hoi',job:'Metalworker',place:'B2',slot:0,look:L(.12,1.8,1.04,0,3,0,0,3,0,1,2,11,0,0,0,0,1),
  greet:[...A('She turns eighteen hundred times a minute, that bearing. I worked it out. I go and stand near her at lunch.','They bring their own bearings, the Department. In boxes. (He says "boxes" as if it were a medical word.)','Goldwell offered me work. Capping bottles. I said I would think about it, and I thought about it.','I hear the buckets through the wall. Clank, clank. I could make them a better bucket. That isn\'t the point, is it.'),
    {if:g=>g.stage('lights')===40,text:'Daytime! Did you know there is sun on this wall until ten? I had no idea.'},
    {if:g=>g.like('tsang')>=65,text:'Ah, good, hold this. No, the other end. The end that isn\'t hot.'},
    {text:'(He switches something off, and the light on the landing comes up a little.) Sorry. What? Sorry. Yes?'}],
  topics:[{id:'lathe',label:'the lathe',if:g=>g.stage('lights')>=20&&g.stage('lights')<30,node:'lathe'},{id:'bearing',label:'a pump bearing',if:g=>ms(g)>=60&&!ended(g)&&!g.has('bearing'),node:'bearing'},{id:'work',label:'work',node:'work'},{id:'fookon',label:'Fook On House',node:'fookon'},{id:'water',label:'the water',node:'water'},{id:'quiet',label:'the noise',node:'quiet'}],
  nodes:{
    lathe:{text:'It is me? The stairs? (He looks at the lathe the way you would look at a dog that has eaten a hat.) I run her at night because the current is steadier. I didn\'t think why it was steadier. It was steadier because I had all of it.',options:[{text:'Then cut by day. Everyone on the stairs would thank you.',if:g=>fresh(g,'lathe'),check:{skill:'talk',dc:3},to:'day',fail:'day2'},{text:'I carry parcels up stairs like that. In the dark you count every step.',if:bg('courier'),to:'day'},{text:'Give the lathe its own fuse. Here is 20 for parts and your time.',if:g=>g.money>=20,to:'fuse'},{text:'I\'ll wire it a separate fuse downstairs.',to:'fuse2'}]},
    day:{text:'By day. The orders will be late. But they\'re late now, and the customers always say "no hurry" in that voice. All right. By day.',do:g=>{adv(g,'lights',40);g.addLike('tsang',8);g.addLike('cheung',12);g.addLike('leung',5)}},
    day2:{text:'By day there are children in the doorway, asking what it does. What does it do! It makes everything! I\'d never finish. Let me think about it tonight. Or give me my own fuse.',do:tired('lathe')},
    fuse:{text:'Twenty, that\'s fair. I\'ll do it before supper. (He does. It takes him nine minutes, and he labels it in capitals.)',do:g=>{if(g.pay(20)){adv(g,'lights',30);g.addLike('tsang',6);g.addLike('cheung',10)}}},
    fuse2:{text:'You can? Use proper wire, the hardware shop has it on cards. Not a hairpin. The last person used a hairpin.'},
    bearing:{text:'For the well pump. (He wipes his hands before he answers.) I have the steel. It is a day\'s work, and it must be right to a hair, or the pump eats it. Forty for the steel, and nothing for me.',options:[{text:'Here is 40.',if:g=>g.money>=40,to:'b1'},{text:'You owe the stairs one, I think.',if:g=>g.stage('lights')>=30,to:'b2'},{text:'Let me work the lathe with you, and call it even.',if:g=>fresh(g,'bear'),check:{skill:'craft',dc:4},to:'b3',fail:'b4'},{text:'I\'ll come back.'}]},
    b1:{text:'(By evening it is done.) Don\'t drop it. If you drop it, don\'t tell me, just let me believe.',do:g=>{if(g.pay(40)){g.give('bearing');g.addLike('tsang',5)}}},
    b2:{text:'I do owe the stairs. I\'d been wondering how one pays a stair. Take it, I cut it already. I had a feeling, and some steel.',do:g=>{if(!g.has('bearing'))g.give('bearing')}},
    b3:{text:'Slower. Slower. There, hear that? She stopped complaining. (By evening there is a steel ring between you, still warm.) You have good hands. Take it.',do:g=>{if(!g.has('bearing'))g.give('bearing');once('tsangtrain',g=>{g.train('craft',1);g.addLike('tsang',12)})(g)}},
    b4:{text:'Well, now it\'s a very nice ashtray. No, no, it happens, I have a whole box of ashtrays. We can try again tomorrow, or you can pay for the steel and stand over there.',do:tired('bear')},
    work:{text:'Hinges, taps, scissors, one false leg. Someone downstairs orders two hundred of a small brass thing every month, and won\'t say what it is for. I lie awake.'},
    fookon:{text:'I came for a month, to share a room with my cousin. The cousin left. That was sixteen years ago. I still call it "my cousin\'s place".'},
    water:{text:'I need a bucket a day to cool the steel. When there is none, I use tea. The tools come out a lovely colour.'},
    quiet:{text:'When she stops, I hear everything. The pipes, the neighbours, my own head. People complain about the noise. I complain about the other thing.'},
  }},'A pump is a simple question. People are the complicated part. I\'ll come if I can stand.',{
    repair:{dc:3,like:58,if:g=>g.has('bearing'),yes:'A good bearing, in our pump. Yes. Where do I put my hand?',no:'I\'d like to. But Kwok said "next week" about it two years ago, and I\'m still in that week.'}});

npcs.leung=meet('leung',{name:'Mrs Leung Sau-han',job:'Fish-ball maker',place:'B4',slot:0,look:L(1,2.7,.95,6,2,6,6,4,0,1,3,3),
  greet:[...A('I pay for my water now, like a duchess. It tastes exactly the same.','A meter, a form, and an inspector who ate eleven. He called it sampling.','You cannot make fish balls from truck water, it tastes of truck. I\'m moving across the road. I\'ve bought a sign.','(She does not stop working.) Thirty buckets a day, up four floors. I had five girls here. Now I\'ve three. What did you want?'),
    {if:g=>g.like('leung')<35,text:'I remember you. Eat something, then leave.'},
    {if:g=>g.like('leung')>=65,text:'There you are, thin as a receipt. Sit. Open your mouth. Now chew.'},
    {if:g=>ms(g)===40,text:'You\'ve got green paint on your sleeve, and you\'re looking at my ceiling. So you followed the pipe. Shut the door.'},
    {text:'If you\'re buying, it\'s by the kilo. If you\'re selling, it\'s no. If you\'re hungry, that\'s different, sit down.'}],
  topics:[{id:'pipe',label:'the pipe',if:g=>ms(g)>=40&&ms(g)<100,node:'pipe'},{id:'loan',label:'the loan',if:g=>g.stage('fund')>=20&&g.stage('fund')<40&&!g.flag('c_leung'),node:'loan'},{id:'arrears',label:'eleven years of water',if:g=>ms(g)>=60&&!ended(g)&&!g.flag('fundok'),node:'arrears'},{id:'work',label:'work',node:'work'},{id:'yau',label:'Old Yau',node:'yau'},{id:'water',label:'the water',node:'water'},{id:'husband',label:'the man at the window',node:'husband'}],
  nodes:{
    pipe:{text:g=>ms(g)>40?'You\'ve heard it. He offered, I accepted. I\'d do the same tomorrow, and I\'d probably still not mention it.':'Eleven years ago my husband had his stroke, and I was carrying water up four floors with one hand and him with the other. One morning there was a tap. No bill, no note. I asked Old Yau, and he said, "What tap?" So I thought, right, what tap.',
      options:[{text:'And then you started a business on it.',if:g=>ms(g)===40,to:'pipe2'},{text:'Did he keep any record of it?',if:g=>ms(g)===40,to:'pipe3'},{text:'I see.',if:g=>ms(g)>40}]},
    pipe2:{text:'Five women eat because of that business. Yes, on free water. Yes, I knew. Every year I meant to say something, and every year there were more fish. He put it all in the water book, if you want it in ink. He was taking it to Szeto, the letter writer, last I saw. Third floor of Jade Mansion.',do:g=>adv(g,M,50)},
    pipe3:{text:'He recorded his own sneezes. There is a water book, thick, green, smells of oil. He took it over to Szeto the letter writer the week before he died, third floor of Jade Mansion. I thought he was having it bound.',do:g=>{adv(g,M,50);once('kindleung',g=>g.addLike('leung',5))(g)}},
    loan:{text:'Three hundred, yes. For the machine. Look at it, isn\'t it horrible? It does the work of two girls, so I hired two more to keep up with it. Lo never asked for it back. I took that as a sign of character.',options:[{text:'The pump needs it now, or your machine runs dry.',if:g=>fresh(g,'loan'),check:{skill:'talk',dc:4},to:'loan1',fail:'loan2'},{text:'I kept a stall. You have it. It\'s in the flour tin, isn\'t it?',if:bg('hawker'),to:'loan1'},{text:'You take two hundred orders at New Year alone. Pay it out of those.',if:g=>fresh(g,'loanw'),check:{skill:'wits',dc:4},to:'loan1',fail:'loan3'},{text:'I\'ve done mornings here. I know what this place makes.',if:g=>!!g.flag('work_leung')&&g.like('leung')>=55,to:'loan1'},{text:'Think about it.'}]},
    loan1:{text:'(She takes down a flour tin, and there is no flour in it.) Three hundred. Don\'t tell the girls, they think I keep it in the rice.',do:g=>collected(g,'leung')},
    loan2:{text:'Everyone\'s need is urgent when it\'s my tin. Come back when you\'ve done a morning or two here, and seen where the money goes.',do:tired('loan')},
    loan3:{text:'Don\'t tell me my own New Year. You\'ve counted the orders and left out the fish. Come back when you\'ve done a morning or two here.',do:tired('loanw')},
    arrears:{text:'I wondered when someone would add it up. Go on, then. What does the book say I owe?',options:[{text:'It says he never charged you. I\'m asking anyway. The pump needs it.',if:g=>fresh(g,'arr'),check:{skill:'talk',dc:4},to:'arr1',fail:'arr2'},{text:'Four hundred and fifty. I did it twice.',if:bg('clerk'),to:'arr1'},{text:'You fed the pump-man for eleven years. Now feed the pump.',if:g=>g.like('leung')>=65,to:'arr1'},{text:'I\'ll work it out later.'}]},
    arr1:{text:'(A long silence, with fish in it.) I\'d been paying him in soup. He wrote down the soup too, did he? All right. I\'ll cover the pump. In front of people, mind. If I\'m going to be decent, I want it seen.',do:g=>{g.setFlag('fundok');g.setFlag('leungpays')}},
    arr2:{text:'You\'ve got the look of someone who\'s practised that on the stairs. No. Not today. There\'s a fund for this, go and ask Lo what he did with it.',do:tired('arr')},
    work:{text:g=>g.flag('work_leung')===g.day?'You\'ve done today\'s. Go home, you smell of it.':'I need hands. Squeeze, scoop, drop. Eighteen dollars a shift, and nobody\'s asked for their fingers back yet.',options:[{text:'I\'ll do a shift.',if:g=>g.flag('work_leung')!==g.day,to:'shift'},{text:'Not today.'}]},
    shift:{text:g=>g.bg==='courier'?'(You are fast. Before long, the girls are racing you.) Hm! Eighteen, and two more for the entertainment. Come tomorrow.':'(By the end you have made four hundred, and remember none of them fondly.) Not bad. Some of them are even round. Eighteen.',do:g=>{if(g.flag('work_leung')!==g.day){g.setFlag('work_leung',g.day);g.earn(g.bg==='courier'?20:18);g.addLike('leung',5)}}},
    yau:{text:'He came up on Sundays and ate six, always six, and said they were "adequate". He sat with my husband. They didn\'t talk. My husband can\'t, and Yau wouldn\'t. They got on very well.'},
    water:{text:g=>ms(g)<40?'Water? Mine is fine. (A pause.) I mean, it\'s terrible. Like everybody\'s.':'Two hundred litres before breakfast. You can\'t wash fish with good intentions.'},
    husband:{text:'That\'s Mr Leung. He understands everything. He laughs if you drop something, so I drop something most days.',options:[{text:'(Sit with him for a while.)',if:g=>!g.flag('sat'),to:'sit'},{text:'(Leave him the pocket radio.)',if:g=>g.has('radio')&&!g.flag('leungradio'),to:'radio'},{text:'Good evening, Mr Leung.'}]},
    sit:{text:g=>g.bg==='nurse'?'(You show her how to prop his arm so the hand doesn\'t swell. She watches closely, says nothing, and then gives you a bag of fish balls you could use as a pillow.)':'(You sit. A pigeon lands on the rail, considers you both, and slips. Mr Leung laughs until he has to be patted. So do you.)',do:once('sat',g=>g.addLike('leung',g.bg==='nurse'?18:10))},
    radio:{text:'(He turns the dial with one finger, past the opera, past the news, and stops at the shipping forecasts. Mrs Leung puts down her spoon.) He was a ship\'s cook. Did you know that? No. How would you?',do:g=>{if(g.take('radio')!==false){g.setFlag('leungradio');g.addLike('leung',20)}}},
  }},'I\'ll be there early. I\'m the one they\'ll be looking at, so I\'ll wear the good jacket.',{
    repair:{dc:4,if:g=>g.flag('leungpays'),yes:'I\'ve had eleven years off that pump. Yes. And I\'ll bring food, people vote better with food.',no:'And who carries my water while Kwok has it in pieces on the floor? Convince me tomorrow.'}});

npcs.mak=gift('mak',meet('mak',{name:'Mak Tin',job:'Pigeon keeper',place:'roofB',slot:0,look:L(.02,.4,1.05,1,4,2,2,7,1,1,11,11,1,11,1,6),
  greet:[...A('The birds bathe on Wednesdays now. I\'ve given them a tray. They fight over it like tea house customers.','A lady with a clipboard asked how many birds. I said some. She wrote "some". I like her.','Nobody left on the top floor but me. It\'s peaceful. I don\'t recommend it.','They walk past me with buckets, and don\'t look at the pipe. I look at it. It\'s dry as a stick.'),
    {if:g=>g.stage('nine')===40,text:'Number Nine\'s asleep on the good perch. He\'s got a taste for rice now. Whose doing is that?'},
    {if:g=>ms(g)===30,text:'You came across the planks along that pipe, didn\'t you? Your sleeve\'s got the paint on it. Yau\'s green.'},
    {if:g=>g.stage('nine')===10,text:'No sign of him. I\'ve been whistling since dawn. A man on Jade Mansion has started whistling back.'},
    {text:'Slowly, slowly. They don\'t mind strangers, they mind elbows.'}],
  topics:[{id:'pipe',label:'the green pipe',if:g=>ms(g)>=30&&!ended(g),node:'pipe'},{id:'nine',label:'Number Nine',if:g=>g.stage('nine')<30,node:'nine'},{id:'nineback',label:'(Hand over the shoebox)',if:g=>g.stage('nine')===30&&g.has('nine'),node:'nineback'},{id:'pole',label:'your net pole',if:g=>g.stage('kite')===10&&!g.flag('pole'),node:'pole'},{id:'birds',label:'the birds',node:'birds'},{id:'roofs',label:'the roofs',node:'roofs'},{id:'yau',label:'Old Yau',node:'yau'}],
  nodes:{
    pipe:{text:g=>ms(g)>30?'Down the back wall to Mrs Leung\'s, fourth floor. I kept his secret for eleven years. It was easy, nobody asks a pigeon man about plumbing.':'Yau laid it at night, one length at a time, over a week. Told me he was "airing it". I held the torch. It goes down the back of this building to the fourth floor, and I\'ve not said so before now because you\'re the first person to ask.',do:g=>adv(g,M,40),options:[{text:'Why did he do it?',to:'why'},{text:'I\'ll go down and see.'}]},
    why:{text:'I asked him. He said water runs downhill, and he was only helping it. He was a terrible liar. His ears moved. Ask Mrs Leung, she\'ll tell you after she feeds you.'},
    nine:{text:g=>g.stage('nine')>=20?'The seamstress? On three? He\'s been living in ladies\' tailoring?':'My best bird. Pale, heavy, thinks he owns the place. Three days gone. He has flown home from an island in a storm, and he\'s got lost over a car park. Ask people, would you? They\'ll talk to you. They think I smell.',do:g=>adv(g,'nine',10),
      options:[{text:'She set his wing, and feeds him by hand. Let him stay with her.',if:g=>g.flag('yipkeep')&&fresh(g,'mak9'),check:{skill:'talk',dc:4},to:'stay',fail:'nostay'},{text:'Let him stay. And here\'s a bag of seed, so you can visit with something in your hand.',if:g=>g.flag('yipkeep')&&g.has('birdseed'),to:'stay2'},{text:'I\'ll see what I can do.'}]},
    stay:{text:'She talks to him? What about? (You tell him.) I\'ve had that bird six years, and I mostly tell him the wind. Well. Sundays. I\'d want to come on Sundays.',do:g=>{adv(g,'nine',50);g.addLike('mak',8);g.addLike('yip',20)}},
    stay2:{text:'Good seed, this. (He turns the bag over a few times.) Sundays, then. I\'d better find my other shirt.',do:g=>{if(g.take('birdseed')!==false){adv(g,'nine',50);g.addLike('mak',12);g.addLike('yip',20)}}},
    nostay:{text:'He\'s a racer, not a cushion. Bring him home. Or give me a day to get over it. Or bring me something to visit with.',do:tired('mak9')},
    nineback:{text:'There he is! Look at you, you fat disgrace. Who did this wing? That\'s better than I\'d have done. (He gives you 25 dollars in very small coins, and looks away over the roofs for a while.)',do:g=>{if(g.take('nine')!==false){adv(g,'nine',40);g.earn(25);g.addLike('mak',22)}}},
    pole:{text:'For the girl\'s kite? Take it, it\'s by the coop. It\'s caught one pigeon, two hats and a set of teeth. Bring it back.',do:once('pole',g=>g.addLike('mak',2))},
    birds:{text:'Forty-one. They leave every morning and they come back every evening, and every evening I\'m surprised. That\'s all it is. That\'s the whole hobby.',options:[{text:'How do you stay so steady up here?',if:g=>!g.flag('maktrain')&&g.like('mak')>=65,to:'train'},{text:'It sounds like enough.'}]},
    train:{text:'Weight low, hands quiet, and never be in the middle of a thought when you\'re in the middle of a plank. Go on, try it with a bird on your head.',do:once('maktrain',g=>g.train('nimble',1))},
    roofs:{text:'Lucky Court that way, Jade Mansion that way, planks between. There\'s a Department lady over on Jade Mansion, counting water tanks. She said good morning to my birds, so I didn\'t tell her she\'s standing on somebody\'s kitchen.'},
    yau:{text:'Every evening he came up, put his hand flat on the tank, and stood there. I thought he was praying. He was feeling whether the pump was still shaking it.'},
  }},'Meetings are where people decide about roofs without looking at one.',{
    repair:{dc:4,if:g=>g.stage('nine')>=40,yes:'You sorted out my bird, I\'ll find my shirt. My hand\'s yours.',no:'Fix it, don\'t fix it. Will anyone be coming up here with forms, afterwards? That\'s what I want to know.'}}),
  'birdseed','(Give him a bag of birdseed)','Cracked corn as well! You\'ll spoil them. (Something lands on your shoulder, and looks into your ear.) See, they know who paid.',12);

npcs.raymond={name:'Raymond Pang',job:'Goldwell agent',place:'lobbyC',slot:0,look:L(.1,1.3,1.02,0,2,2,0,0,1,1,3,3,1,3),
  greet:[...A('Congratulations. I mean it, a bit. My mother rang to tell me how well you spoke. She\'s in Jade Mansion, second floor. She voted against me.','Municipal water. Well, I can\'t undercut the government. I\'ve got an interview with them on Monday.','Smooth as anything. You\'d be surprised how quiet a lobby gets. I grew up in this one, and it was never quiet.','You kept the well and lost a building. I\'d have paid you for that. I\'m not sure that makes me the villain.'),
    {if:g=>g.flag('saw'),text:'Good evening. (His shoes are very clean, except for a ring of well mud.)'},
    {if:g=>ms(g)>=60,text:'Yau\'s heir! I was hoping we\'d bump into each other. I\'ve been standing here since lunch so that we would.'},
    {text:'Goldwell Bottled Water. Free sample? Free calendar? The calendar\'s mostly pictures of water.'}],
  topics:[{id:'goldwell',label:'Goldwell',node:'gold'},{id:'offer',label:'the offer',if:open,node:'offer'},{id:'jade',label:'Jade Mansion',node:'jade'},{id:'mother',label:'your mother',node:'mother'}],
  nodes:{
    gold:{text:'We bottle, we truck, we deliver. Clean and regular. People pay for water here already, they just pay in stairs.',options:[{text:'Why does a bottling company care about this well?',if:g=>fresh(g,'ray')&&!g.flag('raywell'),check:{skill:'wits',dc:3},to:'gold2',fail:'gold3'},{text:'I\'ll take a calendar.'}]},
    gold2:{text:'(He looks up the stairwell, then down.) Because it\'s good. It comes through ninety metres of granite. We\'ve got nothing as clean on the books. I\'m not supposed to say that until after somebody signs.',do:g=>g.setFlag('raywell')},
    gold3:{text:'We care about communities! It says so on February.',do:tired('ray')},
    offer:{text:g=>g.has('contract')?'You\'ve got the papers. Put them to your meeting. I\'ll be here, being hopeful.':'Two hundred dollars to every flat, in an envelope. We take the well, and run trucks morning and evening. No pump, no Kwok, no buckets. People will listen to you. You\'re the one who read the book.',
      options:[{text:'I\'ll take the contract to the meeting.',if:g=>!g.has('contract'),to:'sign'},{text:'You\'ve been measuring our well at night. Four times. Make it three hundred.',if:g=>!g.flag('better')&&g.flag('saw'),to:'better'},{text:'Granite water, you said. Three hundred.',if:g=>!g.flag('better')&&g.flag('raywell')&&fresh(g,'hag'),check:{skill:'talk',dc:3},to:'better',fail:'hag'},{text:'Three hundred, and the first year\'s trucks free.',if:g=>!g.flag('better')&&!g.flag('raywell')&&fresh(g,'hag'),check:{skill:'talk',dc:6},to:'better',fail:'hag'},{text:'What does page seven mean?',to:'seven'},{text:'Not today.'}]},
    sign:{text:'Good. Nobody has to like me. They only have to be tired of carrying things.',do:g=>{if(!g.has('contract'))g.give('contract')}},
    better:{text:'(He laughs, and it is the first real thing he has done.) My boss is going to ask who told you. Three hundred a flat, and a year of trucks at no charge. It\'s in the margin, I\'ve initialled it. Here.',do:g=>{g.setFlag('better');if(!g.has('contract'))g.give('contract')}},
    hag:{text:'I can\'t. I\'ve got a number in my head, and a man in an office who put it there. Try me tomorrow, when I\'ve had less coffee.',do:tired('hag')},
    seven:{text:'It means the well is ours for good. If the trucks stop, you can\'t open it again. I\'d rather you asked than didn\'t. Don\'t tell anyone I said so.'},
    jade:{text:'I was born on the second floor. I learned to ride a bicycle in this lobby. There wasn\'t room to turn, so I got very good at one direction.'},
    mother:{text:'She won\'t leave. I\'ve rented her a flat with a lift. She says a lift is just a cupboard with opinions. I tell myself that if the well closes, she\'ll have to come. I don\'t say that to customers.',do:once('raymum',g=>g.addLike('raymond',5))},
  }};

npcs.szeto=gift('szeto',meet('szeto',{name:'Szeto Man',job:'Letter writer',place:'C3',slot:0,look:L(.92,.5,1.01,7,1,3,5,3,1,1,9,3,1,10),
  greet:[...A('I am writing the rota in verse. Miss Ng has asked me to stop.','Forms, forms, forms. I charge by the box. I may buy a hat.','Everyone wants one last letter: "We are moving, the new address is." I have written it sixty times, and I\'ve begun to dislike the word "new".','A woman from Fook On asked me to write to the newspaper about buckets. I did it for nothing. I mentioned you kindly.'),
    {if:g=>ms(g)===50,text:'You have his ears. Yau\'s. He said someone would come, and he said they would be late. Come in, don\'t touch the wet ones.'},
    {if:g=>g.stage('letters')===20,text:'You delivered it? Good. (A pen is straightened.) Why are you looking at the ink?'},
    {if:g=>g.like('szeto')>=65,text:'Sit. I\'ve just finished an apology for a butcher, and I need to talk to someone who isn\'t sorry.'},
    {text:'Letters, forms, complaints, condolences. Complaints are half price before noon, I enjoy them.'}],
  topics:[{id:'book',label:'the water book',if:g=>ms(g)===50,node:'book'},{id:'delivery',label:'an errand',if:g=>g.stage('letters')<10,node:'errand'},{id:'ink',label:'Cheung\'s letters',if:g=>g.stage('letters')===20,node:'ink'},{id:'son',label:'Cheung\'s son',if:g=>g.stage('letters')===30,node:'son'},{id:'forms',label:'Form 11',if:g=>g.has('forms')&&!g.flag('signC'),node:'forms'},{id:'cert',label:'a dentist\'s papers',if:g=>g.stage('cert')===20&&g.has('cert')&&!!g.flag('sawcert')&&!g.flag('certletter'),node:'cert'},{id:'work',label:'work',node:'work'},{id:'yau',label:'Old Yau',node:'yau'},{id:'jade',label:'Jade Mansion',node:'jade'}],
  nodes:{
    book:{text:'He left it with me in a biscuit tin. He said, "Give it to whoever comes about the tap." Not family. The tap. I have not read it. I have read the first ninety pages.',options:[{text:'What does it say?',to:'book2'},{text:'I\'ll read it myself.',to:'book3'}]},
    book2:{text:'That the pump\'s bearing has been failing for two years. That he knew why. One tank was feeding two buildings, and he had joined them himself. He writes, "Close the pipe and she is dry. Leave it and we all are." Then a page about soup. Take it, and go and look at the pump, in the covered passage.',do:g=>{if(!g.has('waterbook'))g.give('waterbook');adv(g,M,60)}},
    book3:{text:g=>g.bg==='clerk'?'(You go straight to the back, where the totals are.) The pump hours double eleven years ago, and never come down. The last line says, "Bearing. Weeks, not months. Passage. Go and listen to it."':'(You turn to the last page.) "Bearing nearly gone. Fook On pipe still open, my doing. Could not close it. Whoever reads this, go to the passage and listen to her."',do:g=>{if(!g.has('waterbook'))g.give('waterbook');adv(g,M,60)}},
    errand:{text:'Are you going past Fook On? A letter for Cheung, on the door. It\'s from his son. It came, ah, to me. By mistake. It often does.',options:[{text:'I\'ll take it.',to:'errand2'},{text:'Not now.'}]},
    errand2:{text:'Good. Read it to him if he asks. Slowly. He likes the parts about weather.',do:g=>{if(g.stage('letters')<10){g.give('sonletter');adv(g,'letters',10)}}},
    ink:{text:'The knee. I put in the knee. (Szeto closes the inkwell.) His letters to the boy came back. No such person, no such address. The first time, he stood where you are standing and asked, "Anything?" And I heard myself say, "Yes."',do:g=>adv(g,'letters',30),options:[{text:'For how long?',to:'ink2'},{text:'He should know.',to:'ink3'}]},
    ink2:{text:'Forty-one letters. It is the best work I\'ve done, and I can never show it to anyone. I would stop if I knew where the boy was. Bing at the cart feeds everybody from the bus depot. I have never dared ask her.'},
    ink3:{text:'Then you tell him. I\'ve tried. I get as far as "Dear Cheung". Or find the son, if you can. Bing at the cart knows every working man this side of the road.'},
    son:{text:'Well? Have you decided I\'m a criminal? I\'ve considered it myself, but the pay is wrong.',options:[{text:'I know where he is. He drives the number eleven, from the depot.',if:g=>g.flag('foundson'),to:'son2'},{text:'I\'m still deciding.'}]},
    son2:{text:'(For once Szeto writes without looking up, crosses nothing out, and stops after two lines.) "Your father waits for the post. I have been answering for you, and I am not good enough at it." Bing will hand it over with his noodles. Now go away, please, I have something in my eye. It\'s ink.',do:g=>{if(g.stage('letters')<60){adv(g,'letters',60);g.addLike('szeto',15);g.addLike('cheung',25);g.train('talk',1)}}},
    forms:{text:'Form 11! In triplicate! I\'ve only heard stories. It must be filled in exactly, and it wants a name from Jade Mansion. I can do both for fifteen dollars.',options:[{text:'Here is 15.',if:g=>g.money>=15,to:'f1'},{text:'I\'ve filled in worse. Just sign it.',if:bg('clerk'),to:'f2'},{text:'I\'ll fill it in. You sign.',if:g=>fresh(g,'f11'),check:{skill:'wits',dc:4},to:'f2',fail:'f3'},{text:'As a favour?',if:g=>g.like('szeto')>=60,to:'f1b'},{text:'Later.'}]},
    f1:{text:'(It takes an hour. Szeto adds a semicolon to a government form, and looks ten years younger.) Signed for Jade Mansion. You\'ll want somebody from Fook On, too. Try the watchman, he has a lovely hand.',do:g=>{if(g.pay(15))signC(g)}},
    f1b:{text:'For you, and for the pleasure of box nineteen. Done, and signed for Jade Mansion. The watchman at Fook On can sign for his.',do:signC},
    f2:{text:'(Szeto reads your answers, looking for a mistake, and is disappointed.) Correct. Even box nineteen. Signed for Jade Mansion. The watchman at Fook On can sign for his.',do:signC},
    f3:{text:'You\'ve registered Kam Shing as a boat. It\'s an easy mistake, box nineteen is a trap. I\'ll find you a fresh copy by tomorrow, or pay me and I\'ll do it now.',do:tired('f11')},
    cert:{text:'"Horses and Cattle, with Merit." Oh, dear. Oh, that\'s wonderful. And he did my crown! Listen. There is an examination for people trained elsewhere. An honest letter, with twenty years of patients behind it, might get him a chair. It would be the truth, so it\'ll need careful wording.',options:[{text:'Write it. I\'ll take it to Fung.',to:'cert2'},{text:'Let me think.'}]},
    cert2:{text:'(Two pages. The phrase "of whom none has bolted" is removed, after discussion.) Give him this with the frame. Tell him it is only paper. Then stand back, he may shout.',do:once('certletter',g=>g.addLike('szeto',5))},
    work:{text:'People tell me what they want to say, and I write what they mean. The gap between those is my living.',options:[{text:'How do you find what they mean?',if:g=>!g.flag('sztalk')&&g.like('szeto')>=60,to:'train'},{text:'A good trade.'}]},
    train:{text:'Ask, then count to six. People will say anything to avoid the seventh second. I have built a career on five and a half.',do:once('sztalk',g=>g.train('talk',1))},
    yau:{text:'He came to me to write one letter, to a relative he\'d hardly met, about a flat. He tore up four. The last one said, "Here is the key. It sticks." I told him it was a bit cold. He said, "No, it\'s accurate."'},
    jade:{text:'There\'s no jade. It isn\'t a mansion. The man who named it also sold me these shoes.'},
  }},'I\'ll take the minutes, if Miss Ng lets me. She says mine have too much atmosphere.',{
    mains:{dc:3,yes:'An address. Do you know what it is to write letters for people for thirty years, and have to put "near the fish shop" at the top? Yes.',no:'And when they count the floors, and don\'t like the answer? Ask me again when you\'ve thought about that.'}}),
  'teatin','(Give Szeto a tin of good tea)','Tea! I\'d write you a thank-you note, but I know what they cost.');

npcs.wingsze={name:'Ho Wing-sze',job:'Water Department surveyor',place:'roofC',slot:0,look:L(.9,1,1.03,5,2,1,0,8,1,1,2,3,1,9),
  greet:[...A('You mended it yourselves. I\'ve filed you under "Private Arrangements", which is where I put things I admire and can\'t approve.','It\'s on the map. I drew the line myself. It wobbles where a pigeon sat on my elbow.','I came to take the survey pegs out. Somebody\'s been hanging washing on them. I\'ve left two.','I heard about Fook On. If you ever change your mind, I\'d have to start the paper again from page one. I\'d do it, though.'),
    {if:g=>g.flag('formsdone'),text:'All three signatures. I showed my supervisor. He asked if you were real.'},
    {if:g=>g.has('forms'),text:'How are the forms? If it\'s box nineteen, everyone cries at box nineteen.'},
    {text:'Careful, that bit\'s a skylight. I found out this morning. They were very nice about it.'}],
  topics:[{id:'survey',label:'the survey',node:'survey'},{id:'mains',label:'the mains',if:open,node:'mains'},{id:'dept',label:'the Department',node:'dept'},{id:'roofs',label:'the roofs',node:'roofs'}],
  nodes:{
    survey:{text:'I\'m counting water tanks. The official map shows this whole place as a grey patch, with "various" written on it. I\'ve counted three hundred and four tanks, and I\'m still in "various".',options:[{text:'What happens when you finish counting?',to:'survey2'},{text:'Good luck.'}]},
    survey2:{text:'Officially, a report. In practice, it depends who asks for what. Nobody in here has ever asked us for anything. My supervisor thinks that means you don\'t need it.'},
    mains:{text:g=>g.flag('formsdone')?'It\'s complete. Take it to your meeting. If they vote yes, I can have a crew here in a month, and in Department time that is tomorrow.':'There\'s a trunk main under the road, forty metres from your square. Forty metres! I could connect you. But you\'d be registered. There\'d be meters, and inspections. Some of the roof building would have to come down, and people who trade without papers would need papers.',
      options:[{text:'Give me the forms.',if:g=>!g.has('forms')&&!g.flag('formsdone'),to:'forms'},{text:'Would the pigeon loft have to go?',if:g=>!g.flag('coopsafe'),to:'coop'},{text:'That\'s a lot of "but".',to:'but'},{text:'I\'ll think about it.'}]},
    forms:{text:'Form 11. One signature from each building. You\'ll do for Lucky Court. There\'s a letter writer on three in Jade Mansion who may enjoy it, and the watchman at Fook On is very polite when he\'s awake.',do:g=>{if(!g.has('forms')&&!g.flag('formsdone'))g.give('forms')}},
    coop:{text:'Loft? I see a "ventilated timber structure, occupied". (She writes that down, and underlines it.) There is no rule about those. I\'d have to invent one, and I\'ve got a lot on.',do:once('coopsafe',g=>{g.addLike('mak',8);g.addLike('wingsze',5)})},
    but:{text:'Yes. I could leave it out. The last man did, in \'71, and people remember him very well. You\'d get clean water for good, and you would stop being a grey patch. Some people here like being a grey patch. They\'ve got reasons.'},
    dept:{text:'I asked for this posting. Everyone thinks I\'m being punished. I had a grandmother who lived in a place like this, and the only address I have for it is "near the fish shop".'},
    roofs:{text:'A pigeon keeper, a child with a kite, and a man who whistles at nothing. It\'s the friendliest site I\'ve ever surveyed. At the reservoir there was only a heron.'},
  }};

npcs.lau=meet('lau',{name:'Lau Yuk-chun',job:'Tea house keeper',place:'tea',slot:0,look:L(.97,1.7,1,6,3,6,0,8,0,1,2,3),shop:{sells:{teatin:22,cake:5,sweets:4},buys:.5},
  greet:[...A('Twelve pots an hour, and the boiler sings. The rota is on the wall. Yes, you\'re on it. No, you can\'t swap.','I\'ve had my first water bill. I read it aloud to the whole room, and we drank to it.','The truck water makes the tea taste like a bus. Half my regulars have gone. The other half came to say so.','Sit, there\'s water here. (She sees who is behind you, from Fook On, and pours theirs first.)'),
    {if:g=>g.like('lau')>=65,text:'Your table\'s by the wall, I\'ve put a cloth on it. Don\'t get proud, it\'s hiding a hole.'},
    {if:g=>ms(g)>=60,text:'I hear you\'ve been listening to pumps. Sit down. Everyone at every table is pretending not to look at you.'},
    {text:'One, is it? Sit anywhere, mind the leg on that one. You\'re the flat on two. You take it strong, I can tell by the shoes.'}],
  topics:[{id:'water',label:'the water',node:'water'},{id:'loan',label:'the boiler loan',if:g=>g.stage('fund')>=20&&g.stage('fund')<40&&!g.flag('c_lau'),node:'loan'},{id:'gossip',label:'news',node:'gossip'},{id:'yau',label:'Old Yau',node:'yau'},{id:'work',label:'work',node:'work'},{id:'boiler',label:'the boiler',node:'boiler'}],
  nodes:{
    water:{text:g=>ended(g)?'You did that, you know. I tell people. The version I tell depends on who\'s sitting here.':ms(g)>=70?'I have run this place through a typhoon, and two weddings on the same night. I can\'t run it without water. Whatever you put to the meeting, put it plainly.':'I start the boiler at four in the morning, because that\'s when there is pressure. By six it\'s a dribble. Ask Kwok, in the Lucky Court lobby, and then ask him again, he drops his voice at the important part.'},
    loan:{text:'Ah. That. (She polishes a clean cup.) A hundred and fifty, for the boiler. I meant to give it back at New Year. I didn\'t say which one.',options:[{text:'It\'s for the pump. No pump, no boiler.',if:g=>fresh(g,'laul'),check:{skill:'talk',dc:3},to:'l1',fail:'l2'},{text:'We both know what an unpaid slate does to a shop.',if:bg('hawker'),to:'l1'},{text:'You\'d do it for a friend.',if:g=>g.like('lau')>=60,to:'l1'},{text:'I\'ll wash up tonight, and you find the money.',to:'l3'},{text:'Another time.'}]},
    l1:{text:'(She takes it out of a teapot shaped like a pumpkin.) A hundred and fifty. Do you know, I feel lighter. Don\'t tell anybody that\'s how it works, or they\'ll all want to be paid.',do:g=>collected(g,'lau')},
    l2:{text:'It\'s the end of the month. Look at that table, that\'s one pot and four hours. Come back tomorrow, or come round this side and wash up.',do:tired('laul')},
    l3:{text:'(Two hundred and eleven cups. You know, because she counts them back.) Well! I couldn\'t watch you do that and not open the pumpkin. The whole hundred and fifty. Sit down before you fall down.',do:g=>{if(!g.flag('c_lau')){collected(g,'lau');g.addLike('lau',10)}}},
    gossip:{text:g=>g.stage('letters')===60?'Cheung\'s son! In a bus hat! The whole of Fook On came down to look at him, as if he were a bridge opening.':g.stage('fund')===50?'Poor Lo. I sent him up a pot, and he sent back a receipt.':g.stage('nine')===50?'Mak bought a shirt. A new one. Nobody\'s to say anything to him, I\'ve told the whole room.':open(g)?'Half of them want to fix it, half want the government, and the Goldwell man has bought tea for the third half.':g.stage('cert')>=30?'The dentist\'s frame is back up. All those theories, wasted.':'The dentist has taken his certificate off the wall. There\'s a pale square where it was. People are building theories around that square.'},
    yau:{text:'Corner table, one pot, no cake, ten years. He\'d put his hand on the pipe by the window before he sat. Left the same tip every time, and it was wrong by one coin, so I\'d notice.'},
    work:{text:g=>g.flag('work_lau')===g.day?'You\'ve done your bit. Drink something.':'I could use someone to carry pots at the evening rush. Fifteen dollars, and you keep what you overhear.',options:[{text:'Hand me an apron.',if:g=>g.flag('work_lau')!==g.day,to:'shift'},{text:'Not tonight.'}]},
    shift:{text:g=>g.bg==='hawker'?'(You sell nine almond cakes nobody came in for.) I\'ve been trying to shift those since Tuesday. Twenty. Don\'t open a place near me.':'(You break one cup, and learn who is not speaking to whom.) Fifteen. The cup was ugly.',do:g=>{if(g.flag('work_lau')!==g.day){g.setFlag('work_lau',g.day);g.earn(g.bg==='hawker'?20:15);g.addLike('lau',4)}}},
    boiler:{text:'Second-hand, off a ferry. It came through the door sideways, with the door off. My husband wanted a jukebox. He\'s in the north now, with a jukebox. I kept the boiler.'},
  }},'It would be in here, if there was room. Miss Ng likes the square, because nobody can hide behind a teapot.',{
    mains:{dc:4,yes:'A tap that runs at noon. I could sleep until six. I could have whole dreams. Yes.',no:'Inspectors, in my kitchen? Have you seen my kitchen? Exactly. Ask me tomorrow, I\'ll have cleaned.'},
    repair:{dc:4,like:62,yes:'It\'s our pump. Better the leak you know. Yes, and I\'ll do the tea.',no:'Repaired with which money? No, I know which money. Don\'t look at me like that.'}});

npcs.chan=meet('chan',{name:'Chan Kwai',job:'Pharmacist',place:'pharmacy',slot:0,look:L(.06,1,1.01,3,1,2,1,0,1,1,2,3,2,0),shop:{sells:{bandage:9,syrup:10,sweets:4},buys:.5},
  greet:[...A('Fewer bad stomachs this month. My income is down. I\'m delighted, I\'m fairly sure.','Chlorine! You can smell it! (He breathes in like a man at the seaside.)','It\'s clean, the truck water. I tested it. I was hoping it wouldn\'t be, and I\'m not proud of that.','Three bad backs from Fook On today. I gave them the plasters at cost. Buckets.'),
    {if:g=>g.bg==='nurse'&&!g.flag('chanmet'),text:'You washed your hands before you touched the counter. Ward training? Finally, an adult.'},
    {if:g=>g.like('chan')>=65,text:'Good evening. I\'ve relabelled the whole second shelf. You may look.'},
    {text:'Don\'t lean on the glass, please. What are the symptoms? You all have symptoms.'}],
  topics:[{id:'water',label:'the water',node:'water'},{id:'nurse',label:'the ward',if:bg('nurse'),node:'nurse'},{id:'remedies',label:'remedies',node:'rem'},{id:'pigeons',label:'pigeons',node:'pig'},{id:'fung',label:'the dentist',node:'fung'}],
  nodes:{
    water:{text:g=>ended(g)?'I test it every Monday. I keep a jar from each week, in order. My wife calls it the world\'s dullest museum.':'When the pressure drops, dirt gets sucked in at every bad joint. Then I sell stomach powder. I have written to the authorities nine times. They replied once, to ask which building I meant by "ours".',options:[{text:'What does a good pharmacist want?',if:g=>!g.flag('chanwant'),to:'want'},{text:'Thank you.'}]},
    want:{text:'To be bored. I would like a whole week in which nobody needs me urgently. I opened this shop to sell soap.',do:once('chanwant',g=>g.addLike('chan',8))},
    nurse:{text:g=>g.flag('chanmet')?'How many beds did you have? Thirty? And one sink. I\'ve thought about that sink since you told me.':'Two years? Then you know that nine tenths of it is water, soap and asking twice. Here, take these. I\'d rather they were used by someone who can tie them.',do:once('chanmet',g=>{g.give('bandage');g.addLike('chan',15)})},
    rem:{text:'The left side is medicine. The right side is what people ask for. I don\'t mix them, and I don\'t argue. An argument takes ten minutes, and a peppermint takes one.',options:[{text:'How do you tell what someone really has?',if:g=>!g.flag('chantrain')&&g.like('chan')>=58,to:'train'},{text:'Sensible.'}]},
    train:{text:'Look at the hands, not the face. The face has come to tell you a story. The hands have been at work all week.',do:once('chantrain',g=>g.train('wits',1))},
    pig:{text:'Forty-one pigeons above an open water tank. I wrote that sentence to Mak on a card, with a drawing. He pinned it up. He liked the drawing.',options:[{text:'I\'ll keep a lid on the tank myself.',if:g=>!g.flag('lid')&&ms(g)>=30,to:'lid'},{text:'It\'s probably fine.'}]},
    lid:{text:'A lid! Two planks and some mesh! I\'ve asked for a public health inquiry, and you are offering me a lid. (He looks at you for some time.) That\'s much better.',do:once('lid',g=>g.addLike('chan',12))},
    fung:{text:'Clean hands, good work. I send him people. I asked him once where he had qualified, and he told me about the weather there.'},
  }},'I have a folder. I\'ve had the folder for years. I\'d like to be asked about the folder.',{
    mains:{dc:3,like:58,yes:'Filtered. Tested. Chlorinated. I may weep. I\'ll do it at home. Yes.',no:'I want it more than anybody. That\'s why I don\'t trust it. They\'ve ignored nine letters. Persuade me tomorrow.'}});

npcs.wan=meet('wan',{name:'Wan Sing',job:'Hardware seller',place:'hardware',slot:0,look:L(0,2.9,.99,2,2,0,5,5,0,0,3,11),shop:{sells:{fusewire:6,torch:14,spanner:28,birdseed:6},buys:.5},
  greet:[...A('Washers! Everyone wants to be a plumber now. It\'s the best month since the flood.','They need two hundred taps. Two hundred! I\'ve ordered four hundred, I\'m an optimist.','Nobody mends a thing they\'re leaving. I\'ve sold rope and boxes. Only rope and boxes.','Buckets. I\'ve sold every bucket. I put the price down, before you say anything.'),
    {if:g=>g.bg==='electrician',text:'A wire-puller! Look at the fingertips. Come in, come in, touch things, you know how.'},
    {if:g=>g.like('wan')>=65,text:'My favourite customer. I say it to everyone, but I say it to you first.'},
    {text:'If we haven\'t got it, you don\'t need it. If you need it, it\'s behind the ladder.'}],
  topics:[{id:'stock',label:'the stock',node:'stock'},{id:'bearing',label:'the old bearing',if:g=>ms(g)>=60&&!ended(g)&&!g.has('bearing'),node:'bearing'},{id:'water',label:'the water',node:'water'},{id:'kwok',label:'Kwok',node:'kwok'},{id:'ladder',label:'the ladder',node:'ladder'}],
  nodes:{
    stock:{text:'Eleven thousand items. I know where every one of them is, because it\'s all in one pile. My daughter made me a system. I\'ve got it somewhere.'},
    bearing:{text:'You\'ve heard about my bearing. (He unwraps it from a flannel.) From a ship. Swedish. It would fit that pump. It\'s not for sale, it\'s more of a friend. Ninety.',options:[{text:'Here is 90.',if:g=>g.money>=90,to:'b1'},{text:'It\'s sat in a flannel for years. Let it turn. Thirty-five.',if:g=>g.money>=35&&fresh(g,'wanb'),check:{skill:'talk',dc:5},to:'b2',fail:'b3'},{text:'Swap it for Old Yau\'s wristwatch.',if:g=>g.has('watch'),to:'b4'},{text:'Tsang can make one.',to:'b5'}]},
    b1:{text:'Ninety! I didn\'t think you\'d say yes. Now I feel dreadful. Take the flannel too.',do:g=>{if(g.pay(90)){g.give('bearing');g.addLike('wan',5)}}},
    b2:{text:'"Let it turn." That\'s a low trick, that is. That got me right here. Thirty-five, quickly, before I look at it again.',do:g=>{if(g.pay(35)){g.give('bearing');g.addLike('wan',3)}}},
    b3:{text:'It\'s happy in the flannel. Ask it yourself. No, ask it tomorrow, it\'s had a shock.',do:tired('wanb')},
    b4:{text:'Eleven minutes fast, still? He used to come in here and tell me I was late opening. Done. I\'ll keep it wound.',do:g=>{if(g.take('watch')!==false){g.give('bearing');g.addLike('wan',10)}}},
    b5:{text:'He can. It\'ll be better, too. But it won\'t have been to Sweden.'},
    water:{text:'Bad water\'s good for trade, and I\'m sorry to say I\'ve noticed. Washers, tape, buckets. If it was ever properly fixed, I\'d have to sell people things they wanted.'},
    kwok:{text:'Best hands in Kam Shing, and he buys one washer at a time, so that he\'s got a reason to come in. We\'ve been discussing the same cracked elbow joint for six years.'},
    ladder:{text:'It isn\'t for sale. It\'s holding up the shelf, and the shelf\'s holding up the ceiling. I had a man in who asked to buy the ceiling.'},
  }},'I\'m for whoever needs the most taps.',{
    mains:{dc:3,yes:'A tap in every flat, and a stopcock for every tap. I\'ll vote for it twice if nobody\'s counting. Miss Ng will be counting.',no:'They\'d bring their own taps. Government taps. In a van. No, no.'},
    sale:{dc:4,yes:'Money in every flat, and all of them wanting suitcases with working locks. Go on, then.',no:'Sell the well, and who buys a washer? I\'d be a man with eleven thousand things and a pile.'}});

npcs.siulan=meet('siulan',{name:'Pang Siu-lan',job:'Pawnbroker',place:'pawn',slot:0,look:L(1,.3,1.04,7,1,3,6,2,1,1,3,3,1,10),shop:{sells:{radio:38,abacus:30,torch:12},buys:.6},
  greet:[...A('People are taking things out instead of putting them in. A rice cooker went home today. I nearly waved.','A government address. Do you know what that does for credit? I\'ve bought a second chair.','They\'re all redeeming before they move. I\'ve got shelves I haven\'t seen for ten years.','Six wedding rings from Fook On this week, to pay the carriers. I\'m not charging interest. Don\'t spread it about.'),
    {if:g=>g.like('siulan')>=65,text:'Good evening. No, keep your coat on, I know when somebody\'s only visiting.'},
    {text:'I give a fair price, and I don\'t ask why. The second part is what you\'re paying for.'}],
  topics:[{id:'cert',label:'a framed certificate',if:g=>g.stage('cert')===10,node:'cert'},{id:'work',label:'work',node:'work'},{id:'raymond',label:'Raymond Pang',node:'ray'},{id:'yau',label:'Old Yau',node:'yau'}],
  nodes:{
    cert:{text:'The dentist\'s. The ticket ran out nine days ago, so it\'s mine. I like the ribbon. Forty-five.',options:[{text:'Here is 45.',if:g=>g.money>=45,to:'c1'},{text:'Nobody else is going to buy a dentist\'s name. Let it go for the loan. Twenty.',if:g=>g.money>=20&&fresh(g,'pawn'),check:{skill:'talk',dc:3},to:'c2',fail:'c3'},{text:'The month had a holiday week in it. Your ticket has two days left.',if:g=>fresh(g,'pawnw'),check:{skill:'wits',dc:4},to:'c4',fail:'c5'},{text:'Take Old Yau\'s watch instead.',if:g=>g.has('watch'),to:'c6'},{text:'Not today.'}]},
    c1:{text:'And a pleasure. I shall miss the ribbon.',do:g=>{if(g.pay(45)){g.give('cert');adv(g,'cert',20)}}},
    c2:{text:'That is true, and it\'s annoying. Twenty, what he had for it. He did my bridge, I suppose. (She taps it. It is a good bridge.)',do:g=>{if(g.pay(20)){g.give('cert');adv(g,'cert',20)}}},
    c3:{text:'You\'d be surprised what people buy. I sold a glass eye on Tuesday. Forty-five, or come back tomorrow with a better argument.',do:tired('pawn')},
    c4:{text:'(She counts on her fingers, then on the calendar, then on yours.) So it has. Thirty years, and no customer has ever caught me on a holiday. Take it, and tell nobody.',do:g=>{g.give('cert');adv(g,'cert',20);g.addLike('siulan',12)}},
    c5:{text:'That was last month\'s holiday. Nice try. I do like a customer who can nearly read a calendar.',do:tired('pawnw')},
    c6:{text:'He pawned this every spring and redeemed it every summer, and always paid a day early. Yes. I\'ll take that.',do:g=>{if(g.take('watch')!==false){g.give('cert');adv(g,'cert',20)}}},
    work:{text:'Everybody thinks I\'m the end of the road. I\'m a cupboard. People leave a winter coat here in May and collect it in November. Half this shop is just people without wardrobes.'},
    ray:{text:'My nephew. The Goldwell suit. He is a good boy with a bad job. He\'s been paid to buy a hole in the ground, and nobody\'s told him which way he\'ll fall.'},
    yau:{text:'What did he need the money for, every spring? Pipe. He bought pipe. I looked at the receipt once. I don\'t ask why, but I never said I don\'t look.'},
  }},'I\'ll come and sit with my arms folded. It frightens them into being brief.',{
    sale:{dc:2,yes:'My nephew\'s offer is what it is: money, once. Some people have never had money once. I\'ll vote for them.',no:'No. He was too pleased with himself at lunch. Ask me when he\'s suffered a little.'},
    repair:{dc:5,yes:'Every flat in this place has had something in my shop, and they all came back for it. Eventually. Fine. I\'ll bet on them.',no:'I know what they earn. To the coin. No.'}});

npcs.fung=meet('fung',{name:'Fung Kin-wah',job:'Dentist',place:'clinic',slot:0,look:L(.08,.9,1,0,2,1,1,8,1,1,1,0,2,0),
  greet:[...A('I can rinse as I drill. The patients used to have to hold very still and think of rivers.','The inspector sat in that chair. I talked to him with my hands in his mouth, so he couldn\'t interrupt.','I\'m closing on Friday. Half my patients have moved, and the rest want everything done at once.','I do Fook On people for nothing after six. They bring their own water. I can\'t look at the jug.'),
    {if:g=>g.stage('cert')===40,text:'Ask me a question. Any question. Upper left. No, not that one.'},
    {if:g=>g.stage('cert')===30,text:'Welcome, welcome! Admire the certificate. From there, please. From exactly there.'},
    {text:'Sit, open. Oh, you only want to talk? Close, then. I\'m not used to seeing people closed.'}],
  topics:[{id:'cert',label:'the pale square on the wall',if:g=>g.stage('cert')<20,node:'cert'},{id:'certback',label:'(Bring out the certificate)',if:g=>g.stage('cert')===20&&g.has('cert'),node:'back'},{id:'water',label:'the water',node:'water'},{id:'kayan',label:'Ka-yan',node:'kayan'},{id:'work',label:'work',node:'work'}],
  nodes:{
    cert:{text:'My certificate. It is being cleaned. (He listens to that sentence for a moment.) It is being pawned. The compressor broke. Siu-lan has it, my ticket has run out, and people have begun to look at the wall while I work. Could you get it back? They trust a frame.',do:g=>adv(g,'cert',10),options:[{text:'I\'ll see what she wants for it.'},{text:'What if someone asks what it says?',to:'says'}]},
    says:{text:'Nobody reads a diploma. They look at the ribbon and open their mouths. (He\'s stopped humming.) Do they not?'},
    back:{text:g=>g.flag('sawcert')?'You read it. I can see you\'ve read it. Horses, yes. A horse has forty teeth, and kicks. I came here, and a man had an abscess, and nobody else was going to do it. That was twenty years ago.':'You have it! You didn\'t, ah, read it at all? No? It\'s very dull.',
      options:[{text:'Szeto wrote this letter. There is an examination. Take it.',if:g=>g.flag('certletter'),to:'exam'},{text:'Let me read the small print first.',if:g=>!g.flag('sawcert'),to:'read'},{text:'Hang it high. I won\'t say anything.',to:'hang'},{text:'I\'ll hold on to it a little longer. Szeto may be able to help.',if:g=>g.flag('sawcert')},{text:'Later.',if:g=>!g.flag('sawcert')}]},
    read:{text:'(You read. "Horses and Cattle, with Merit." Fung studies the ceiling.) With merit, though. If there were a way to do it honestly, I would. I wouldn\'t know who to write to. I wouldn\'t know how to begin.',do:g=>g.setFlag('sawcert')},
    hang:{text:'(He uses the tallest nail he owns.) Thank you. Your teeth are free for life. Mine will be grinding.',do:g=>{if(g.take('cert')!==false){adv(g,'cert',30);g.addLike('fung',12)}}},
    exam:{text:'An examination. At my age. With students! (He reads both pages, and sits in his own chair, which he never does.) "Of whom none has complained." That isn\'t true, Bing complained. All right. All right. Ka-yan can test me at breakfast.',do:g=>{if(g.take('cert')!==false){adv(g,'cert',40);g.addLike('fung',22);g.addLike('kayan',8)}}},
    water:{text:'I need it clean, and I need it now. A dentist can\'t say "hold that thought" for forty minutes. I keep a barrel. I boil it at night, the whole clinic steams up, and passers-by think it\'s a laundry.'},
    kayan:{text:'My daughter is on a roof. It isn\'t a guess, she\'s always on a roof. Her teacher says she could go to the big school outside. I say so too, and then I think about the quiet.'},
    work:{text:'It\'s all nerves. Theirs and mine. I hum. I don\'t know I\'m doing it. Someone told me it is always the same tune, and that it\'s the one from the milk advertisement.'},
  }},'The Department would inspect the clinic. I think about that at about three each morning.',{
    mains:{dc:5,like:90,if:g=>g.stage('cert')===40,yes:'Let them inspect. The board will have my name anyway. Yes. My voice went up at the end, but it\'s a yes.',no:'Inspectors? With my wall? I\'m sorry. I can\'t. If I had proper papers, perhaps.'},
    repair:{dc:4,yes:'Our own pump, our own business. Yes. Nobody looks at anybody\'s wall.',no:'I would rather not put my hand up at all. It draws the eye.'}});

npcs.bing=meet('bing',{name:'Ho Bing',job:'Food cart owner',place:'cart',slot:0,look:L(.88,2.3,1.02,4,4,5,0,4,0,1,3,11,0,0,2,3),shop:{sells:{noodles:8,sweets:4},buys:.4},
  greet:[...A('Broth\'s clear as a window. I\'d forgotten it was meant to be. Eat, eat.','They want me to have a licence. For soup! I\'ve got one now. It\'s laminated, so it\'s waterproof, so it\'s a ladle rest.','I park where the truck stops. Forty people in a line, all hungry. I should be happy, shouldn\'t I?','I send the big pot up to Fook On, last thing. Don\'t make a face, it was only going to waste.'),
    {if:g=>g.like('bing')>=65,text:'Same as usual? You haven\'t got a usual. I\'ve decided on one for you.'},
    {if:g=>g.bg==='courier',text:'I know you, you run parcels. You\'ve eaten here standing up. You\'ve eaten here while still moving.'},
    {text:'Noodles! Or advice! The noodles are eight dollars, the advice is worse.'}],
  topics:[{id:'work',label:'work',node:'work'},{id:'son',label:'the bus depot',if:g=>g.stage('letters')===30&&!g.flag('foundson'),node:'son'},{id:'square',label:'the square',node:'square'},{id:'water',label:'the water',node:'water'},{id:'fung',label:'the dentist',node:'fung'}],
  nodes:{
    work:{text:g=>g.flag('work_bing')===g.day?'You\'ve carried enough today. Rest your bowl arm.':'Bowls go up the stairs full, and have to come down empty. Twelve dollars for the round, twenty if nobody\'s soup arrives as a puddle.',options:[{text:'I\'ll take them at a run.',if:g=>g.flag('work_bing')!==g.day,check:{skill:'nimble',dc:3},to:'w1',fail:'w2'},{text:'I\'ll take them slowly.',if:g=>g.flag('work_bing')!==g.day,to:'w3'},{text:'Not today.'}]},
    w1:{text:'Nine bowls, nine landings, not a drop. You\'re wasted on whatever it is you do. Twenty.',do:g=>{g.setFlag('work_bing',g.day);g.earn(20);g.addLike('bing',4)}},
    w2:{text:'(The fourth floor now has a noodle on its ceiling.) How? No, don\'t tell me how. Eight dollars, and I\'ll say it was a pigeon.',do:g=>{g.setFlag('work_bing',g.day);g.earn(8);g.addLike('bing',2)}},
    w3:{text:'Slow and full. My mother would have liked you. Twelve.',do:g=>{if(g.flag('work_bing')!==g.day){g.setFlag('work_bing',g.day);g.earn(12);g.addLike('bing',3)}}},
    son:{text:'Drivers? I feed all of them. Who are you after?',options:[{text:'Cheung\'s son. His father\'s the watchman at Fook On.',to:'son2'},{text:'Nobody. Never mind.'}]},
    son2:{text:'Young Cheung? Number eleven bus, two bowls, extra pepper, every Thursday. Always sits so that he can see the Fook On door. I asked him once why he didn\'t go in, and he paid and left. Get Szeto to write him something true, and I\'ll put it under his bowl.',do:g=>{g.setFlag('foundson');g.addLike('bing',3)}},
    square:{text:'It\'s the only place in Kam Shing where you can see the sky without paying for it in stairs. Miss Ng teaches on that corner. I get the children after, when they\'ve got questions and no money.'},
    water:{text:g=>open(g)?'Make them talk about it out here, by the cart. Nobody can stay angry with steam in their face.':'I used to carry mine from the standpipe by the road, three trips. People said my broth had depth. That was the pipe.'},
    fung:{text:'He pulled one of mine, and called me "steady, girl" the whole way through. I complained. Good job he did, though. Good strong hands.'},
  }},'I\'m setting up right beside it. Civic duty. Also, meetings are hungry.',{
    repair:{dc:3,yes:'We\'ve always done for ourselves here. Badly, but ourselves. Yes.',no:'Kwok\'s fixing it? Kwok fixed my wheel. Look at my wheel.'},
    sale:{dc:4,yes:'Water for the broth, off a truck, no carrying. My back says yes, and my back does most of the voting.',no:'Buy water? To put in soup? To sell to you? I\'d have to charge nine.'}});

/* ---------- the meeting ---------- */
const argue=(p,txt,yes,wits)=>({text:g=>{const n=votes(g,p);return txt+(n>=3?' You look round, and there are already hands waiting to go up.':` You can count ${['no sure hands','one sure hand','two sure hands'][n]}. Three would carry the room.`)},options:[
  {text:'Call the vote.',if:g=>votes(g,p)>=3,to:yes},
  {text:'Speak from the heart, and briefly.',if:g=>votes(g,p)<3&&fresh(g,'speech'),check:{skill:'talk',dc:5},to:yes,fail:'adjourn'},
  {text:wits,if:g=>votes(g,p)<3&&fresh(g,'speech'),check:{skill:'wits',dc:5},to:yes,fail:'adjourn'},
  {text:'Not yet. I need to win some people round first.'}]});
const tail=g=>{const o=[g.flag('told')?'Because you read the book aloud, people know what Yau did, and argue about it fondly. Someone has written "WHAT TAP?" on the green pipe.':'You never told the room about Yau\'s part in it. The water book sits on your shelf, and some evenings you move it to a different shelf.'];
  if(g.stage('letters')===60)o.push('The number eleven bus is late every Thursday, and the watchman at Fook On is wide awake for it.');
  if(g.stage('nine')===50)o.push('On Sundays there are two cups on the seamstress\'s table, and a fat pale pigeon walking between them.');
  if(g.stage('cert')===40)o.push('Fung passes his examination by two marks. The horses stay on the wall, at eye level, beside the new one.');
  if(g.flag('loexposed'))o.push('Lo still sends receipts, but no longer opens the door to hand them over.');
  if(g.stage('kite')===30)o.push('There is a red kite over the roofs most afternoons.');
  return '\n\n'+o.join('\n\n')};
const close=(n,extra)=>g=>{if(ended(g))return;g.setStage(M,n);extra?.(g)};
npcs.ng={name:'Ng Pui-san',job:'Schoolteacher',place:'square',slot:0,look:L(.93,1.1,.99,4,2,6,4,1,1,1,3,3,1,7),
  greet:[...A('Order. Sorry, habit. The rota\'s holding. I give the first floor eight out of ten.','I\'ve got an address to put on the school register. I wrote it on the board, and we all just looked at it.','I had forty pupils. I have seventeen. The seventeen are very well behaved, and I can\'t bear it.','I set the class a sum about buckets and stairs. They got the answer in a minute, and then they asked me why.'),
    {if:g=>ms(g)===80,text:'They\'re all here. I have a bell, and I\'m prepared to use it. Are you ready?'},
    {if:g=>ms(g)===70,text:'I hear you\'ve read Yau\'s book. Reading is the easy half. What are you going to do about it?'},
    {text:'Mind the chalk, that\'s the coast of Africa. We have no classroom, so we have the ground.'}],
  topics:[{id:'call',label:'call a meeting',if:g=>ms(g)===70,node:'call'},{id:'floor',label:'(Speak to the meeting)',if:g=>ms(g)===80,node:'floor'},{id:'water',label:'the water',node:'water'},{id:'school',label:'the school',node:'school'},{id:'yau',label:'Old Yau',node:'yau'},{id:'kamshing',label:'Kam Shing',node:'kam'}],
  nodes:{
    call:{text:'I can fill this square in an hour. I taught most of them to read a clock. But don\'t bring them a problem, they have those at home. Bring a plan, and three people who\'ll put a hand up before the rest dare to.',options:[{text:'Call it. I\'ll have something to say.',to:'called'},{text:'What are the choices, as you see them?',to:'choices'},{text:'Give me more time.'}]},
    choices:{text:'Mend it, with Tsang\'s steel and Lo\'s fund. Join the mains, through the Department woman on the Jade Mansion roof. Sell to the Goldwell man in the lobby under her. Or shut Yau\'s pipe, let Fook On go dry, and call it prudence. I\'ve marked worse answers, but not many.'},
    called:{text:'Good. I\'ll ring the bell, and they can stand here and complain until you\'re ready. It\'s how they relax. Come to me when you want the floor.',do:g=>adv(g,M,80)},
    floor:{text:'(The square goes quiet, floor by floor. People are leaning out of windows.) Order. You have the floor. What are you putting to us?',options:[
      {text:'We repair the pump ourselves.',if:ready.repair,to:'repair'},{text:'We join the city mains.',if:ready.mains,to:'mains'},{text:'We sell the well to Goldwell.',if:ready.sale,to:'sale'},{text:'We shut the pipe to Fook On House.',to:'shut'},
      {text:'(Read them Old Yau\'s last page.)',if:g=>!g.flag('told')&&g.has('waterbook'),to:'tell'},{text:'What do I still need?',to:'need'},{text:'I\'m not ready.'}]},
    need:{text:g=>`For a repair: ${g.has('bearing')?'you have a bearing':'you need a bearing, from Tsang or Wan'}, and ${g.flag('fundok')?'you have the money':'you need money, from Lo\'s fund or Mrs Leung'}. For the mains: ${ready.mains(g)?'the form is complete':'Form 11, from the roof of Jade Mansion, signed by Szeto and Cheung'}. For a sale: ${ready.sale(g)?'you have the contract':'a contract, from Raymond Pang'}. And hands. Go and ask people about the meeting. I don\'t count wishes.`},
    tell:{text:'(You read it out. "Close the pipe and she is dry. Leave it and we all are. Could not close it." Nobody speaks. Then, from somewhere at the back: "Eleven years!" And somebody laughs, and somebody else says, "Well, would you have?") Thank you. That was the truth, and they\'ll vote better for it.',do:once('told',g=>{g.addLike('kwok',5);g.addLike('szeto',5);g.addLike('leung',-6)}),options:[{text:'(Go on.)',to:'floor'}]},
    repair:argue('repair','You hold up the bearing. It catches the light from Bing\'s cart. "One steel ring," you say, "a rota, and two dollars a month. Everybody pays, and everybody is counted."','e100','Set out the pump hours, column by column.'),
    mains:argue('mains','You hold up Form 11. "Clean water, for good. Meters, inspections, and a real address. Some of the roofs will change. I won\'t tell you they won\'t."','e110','Set out what the carriers cost each flat in a year.'),
    sale:argue('sale','You hold up nine pages. "Money for every flat, and trucks twice a day. The well is theirs for good. That\'s page seven. I want you to hear page seven."','e120','Set out what each flat gets, against ten years of repairs.'),
    shut:{text:'"One pipe," you say. "We close one valve, and the pump lives." It costs nothing, and it needs nobody\'s help. Mrs Leung is looking straight at you. So is everybody who lives below her.',options:[{text:'Close it.',to:'e130'},{text:'No. Wait. Let me think again.',to:'floor'}]},
    adjourn:{text:'(It goes well for a minute. Then someone mentions 1971, and it goes on for an hour.) Adjourned until tomorrow, before Bing runs out of bowls. Find three people who\'ll stand with you, or sleep on it and try again.',do:tired('speech')},
    e100:{text:'Hands go up: Kwok\'s first, then a whole landing of them. (It takes one night, two hours longer than Kwok promised. Tsang holds the lamp. At ten past four the pump turns over, coughs, and then makes no noise at all.) Miss Ng writes one word in the minutes, and underlines it.',do:close(100,g=>{g.take('bearing')}),options:[{text:'(And after?)',to:'e100b'}]},
    e100b:{text:g=>(g.flag('leungpays')?'Mrs Leung pays the first year\'s fund herself, loudly. ':'')+'There is a rota on the tea house wall. It is broken weekly, and mended weekly. Fook On has water by right, and pays for it. It will need doing again in ten years, and everyone knows whose turn it is.'+tail(g),options:[{text:'(Go home. Turn the tap.)',end:true}]},
    e110:{text:'The hands go up slowly, some of them only to the shoulder. It is enough. (A month later a crew digs forty metres of road. Wing-sze turns the valve herself, and has to be helped, and the whole square hears it arrive.)',do:close(110,g=>{g.take('forms')}),options:[{text:'(And after?)',to:'e110b'}]},
    e110b:{text:g=>'Every flat has a meter, and every building has a number painted on it. Two roof kitchens come down, and an inspector says "hm" on most landings. '+(g.flag('coopsafe')?'The pigeon loft appears on the plan as a ventilated timber structure, occupied.':'Mak has to move his loft, plank by plank, to the far corner of the roof. The birds take a week to forgive him.')+' Letters come addressed to people by name. The old pump is left in the passage, and people still touch it as they go by.'+tail(g),options:[{text:'(Go home. Turn the tap.)',end:true}]},
    e120:{text:'Nobody cheers. The hands go up quickly, the way you pull off a plaster. (Raymond caps the well on a Tuesday. He has the grace not to bring a photographer.)',do:close(120,g=>{g.take('contract')}),options:[{text:'(And after?)',to:'e120b'}]},
    e120b:{text:g=>(g.flag('better')?'Three hundred to a flat is a deposit somewhere with a lift, and a year of free trucks is long enough to pack properly. ':'Two hundred to a flat lasts most people until spring, and then the trucks start to charge. ')+'One by one the windows go dark. Some of the people who leave are happier, and they write to say so. Raymond\'s mother is the last on her floor. She has a kettle, a chair and a view of the truck.'+tail(g),options:[{text:'(Go home. Fill the kettle from the can.)',end:true}]},
    e130:{text:'You close it yourself, on the Fook On roof. It takes half a turn. Mak holds the torch, as he did before, and says nothing. (By morning the Lucky Court tank is full to the lid. By morning there is a queue on the Fook On stairs.)',do:close(130,g=>{g.addLike('leung',-30);g.addLike('cheung',-10);g.addLike('tsang',-8);g.addLike('mak',-8)}),options:[{text:'(And after?)',to:'e130b'}]},
    e130b:{text:g=>'The pump will last for years now. Your tap runs clear, and you are careful not to run it when the window is open. People do organise. There is a bucket line on Saturdays, and some of Lucky Court joins it. You take a turn. Mr Leung still laughs when somebody drops one.'+tail(g),options:[{text:'(Go home. Turn the tap.)',end:true}]},
    water:{text:'I use it for mathematics. If a tank holds nine hundred litres, and nobody will say where three hundred go, how many adults are lying? The class made it at least four.'},
    school:{text:'Forty pupils, one square, no roof. When it rains we do poetry in the tea house. I have been offered a post outside, with desks. I keep the letter in my pocket, so that I can keep on refusing it.'},
    yau:{text:'He mended our bell, and would not come to the thank-you concert. I sent the concert to him. Forty children, on the second-floor landing, with recorders. He said it was "thorough".'},
    kam:{text:'No one planned it. Somebody needed a room, and built it on top of somebody else\'s. You can call that a mess. I call it a very long sum, with nobody checking the working.'},
  }};

/* ---------- things ---------- */
const getKite=g=>{if(g.stage('kite')===10){g.give('kite');g.setStage('kite',20)}};
const objects={
  bed:{name:'Yau\'s bed',look:'bed',place:'home',slot:0,verb:'Rest',start:'a',nodes:{a:{text:'A narrow bed, made with hospital corners. The pillow has a dent in it that isn\'t yours yet.',options:[{text:'Sleep until tomorrow.',to:'b'},{text:'Not now.',end:true}]},b:{text:'You sleep. At eleven, the sewing machine upstairs stops. Somewhere a pipe goes tock, tock, and then a gap. In the morning it is another day.',do:g=>g.sleep(),options:[{text:'Get up.',end:true}]}}},
  kettle:{name:'Kettle and tap',look:'kettle',place:'home',slot:1,verb:'Turn the tap',node:{text:g=>({100:'The tap runs clear and cold. You let it go for one second longer than you need, and then you think of the rota.',110:'It runs. It tastes faintly of swimming pool, and there is a small clicking from the meter, like someone keeping count.',120:'The tap gives a dry click. You fill the kettle from the can by the door.',130:'It runs clear. You fill the kettle, and one bucket, to take over to Fook On.'})[ms(g)]||'The tap coughs, spits out a brown teaspoonful, and breathes out. The kettle has a neat label on it: "BOIL TWICE".'}},
  toolbox:{name:'Yau\'s toolbox',look:'toolbox',place:'home',slot:2,verb:'Open',start:'a',nodes:{a:{text:g=>g.flag('boxopen')?'Files, rags, a tin of grease. Every tool has its outline drawn on the tray, so that it can be missed.':'Every tool has its outline drawn on the tray. In the outline of a spanner there is a wristwatch, and under it an envelope with "whoever" written on the front.',options:[{text:'Take the watch and the envelope.',if:g=>!g.flag('boxopen'),to:'b'},{text:'Close it.',end:true}]},b:{text:'There is 20 dollars, and a note: "For the first week. It is not the washer, whatever Kwok says. Go up and look. The bed is good. Yau."',do:once('boxopen',g=>{g.give('watch');g.earn(20)}),options:[{text:'Close the lid.',end:true}]}}},
  letterbox:{name:'Letterboxes',look:'letterbox',place:'lobbyA',slot:0,verb:'Look',node:{text:g=>g.stage('letters')===60?'Your box holds a postcard of a number eleven bus. On the back it says, "Thank you. He told me about the knee himself."':ms(g)===110?'Your box has a government envelope in it, with your name, your floor, and the words "Lucky Court". Someone has drawn a small tap on it.':'Thirty-one boxes, for twenty-two flats. Yours still says YAU. Inside are a noodle menu, and a bill for a pipe fitting, stamped PAID.'}},
  tank:{name:'Lucky Court tank',look:'watertank',place:'roofA',slot:0,verb:'Lift the lid',start:'a',nodes:{a:{text:g=>ms(g)>=100?ms(g)===120?'Dry. A spider has moved in, and seems to be doing well.':'Full, almost to the lid. You put your palm flat on the side, as he used to. It is quite still.':'The lid is heavier than it looks. The water would not cover your ankles. From the back of the tank runs a pipe painted green, tidy, clamped every metre. You doubt that it is on any plan. It goes out along the planks, over to Fook On House.',do:g=>adv(g,M,30),options:[{text:'(Put the lid back.)',end:true},{text:'Work out how much is leaving.',if:g=>ms(g)<100&&!g.flag('flow'),check:{skill:'wits',dc:3},to:'b',fail:'c'}]},b:{text:'You time the level against a scratch in the paint. It is about a third of the tank, every day. This isn\'t a leak. Somebody measured it. You chalk the figure on the lid for Kwok.',do:once('flow',g=>g.addLike('kwok',6))},c:{text:'You time it with great care, lose count when a pigeon lands on the lid, and settle for "a lot".',do:g=>g.setFlag('flow')}}},
  valve:{name:'Green valve',look:'valve',place:'roofB',slot:0,verb:'Look',node:{text:g=>ms(g)===130?'Shut. Half a turn. Your fingers have left a clean patch on the wheel.':ms(g)===120?'It is open, and nothing comes through it.':open(g)?'Half a turn would close it, and the pump would have years. The wheel is greased and ready, and has never been used. He looked after it, and never shut it.':'A brass wheel on a green pipe, lovingly greased. The pipe goes over the edge, and down the back wall.'}},
  coop:{name:'Pigeon coop',look:'coop',place:'roofB',slot:1,verb:'Look in',node:{text:g=>g.stage('nine')===40?'Number Nine has the best perch, and two others are pretending that they didn\'t want it.':g.stage('nine')===50?'The perch marked 9 is empty. A bag of good rice hangs from it, tied with collar thread.':'Forty pigeons look at you. There are forty-one numbered perches. Number nine is empty, and none of the others will sit on it.'}},
  fusebox:{name:'Fook On fuse box',look:'fusebox',place:'lobbyB',slot:0,verb:'Open',start:'a',nodes:{
    a:{text:g=>g.stage('lights')>=30?'Everything is labelled, and nothing is warm. One label just says "THANK YOU".':g.stage('lights')===20?'One fat cable climbs to the second floor, sharing a fuse with every bulb on the stairs. It needs a fuse of its own.':'Six fuses, and one of them is a hairpin. The whole box is as warm as a cat.',options:[
      {text:'Work out what is pulling the current.',if:g=>g.stage('lights')===10,check:{skill:'wits',dc:3},to:'b',fail:'c'},{text:'That\'s a motor load. You know it by the scorch.',if:g=>g.stage('lights')===10&&g.bg==='electrician',to:'b'},
      {text:'Fit a separate fuse. (Use a card of wire)',if:g=>g.stage('lights')===20&&g.has('fusewire'),check:{skill:'craft',dc:4},to:'d',fail:'e'},{text:'Fit it properly, with the right tool. (Use wire and spanner)',if:g=>g.stage('lights')===20&&g.has('fusewire')&&g.has('spanner'),to:'d'},{text:'Close it.',end:true}]},
    b:{text:'The scorch is too even for bulbs. That is a motor, starting and stopping. The cable goes up to the second floor, where the man with the lathe lives.',do:g=>adv(g,'lights',20)},
    c:{text:'You touch the hairpin, and the hairpin touches you back. When you can feel your elbow again, you do it the slow way, and follow the cable by eye, up to the second floor. You can hear a lathe.',do:g=>adv(g,'lights',20)},
    d:{text:'A new carrier, a clean twist of wire, and a label. On the second floor the lathe starts up. On the stairs, the lights don\'t even blink.',do:g=>{if(g.take('fusewire')!==false){adv(g,'lights',30);g.addLike('cheung',12);g.addLike('tsang',10)}}},
    e:{text:'There is a small blue flash, and a smell of burnt toast. The wire is gone, and so is some of your confidence. The hardware shop sells it by the card, or Tsang would do the job for 20 dollars.',do:g=>{g.take('fusewire')}}}},
  basket:{name:'Covered basket',look:'crate',place:'A3',slot:0,if:g=>g.stage('nine')>=10&&g.stage('nine')<30,verb:'Lift the cloth',node:{text:'Under a square of good shirting sits a large pale pigeon with a strapped wing. The ring on its leg says 9. It has a saucer, a cushion, and a small embroidered bib.',do:g=>adv(g,'nine',20)}},
  kite:{name:'Kite on the aerial',look:'kite',place:'roofC',slot:0,if:g=>g.stage('kite')===10,verb:'Look up',start:'a',nodes:{a:{text:'The red kite is wound three times round an aerial, on a pole that sways when you breathe.',options:[{text:'Climb.',if:g=>fresh(g,'climb'),check:{skill:'nimble',dc:4},to:'b',fail:'c'},{text:'Lift it off with Mak\'s net pole.',if:g=>g.flag('pole'),to:'d'},{text:'Leave it.',end:true}]},b:{text:'Up, one hand, unwind, unwind, unwind. From here you can see all of Kam Shing, and the road going round it like a moat. You climb down with a kite in your teeth.',do:getKite},c:{text:'You get halfway before the pole leans over to have a look at you. You slide down, minus a button. Mak, on the Fook On roof, has a long net pole. Or you could try again tomorrow.',do:tired('climb')},d:{text:'It takes two tries. On the first you catch a sock. Then the kite comes free, and somewhere below a man shouts, "The picture\'s back!"',do:getKite}}},
  pump:{name:'The well pump',look:'valve',place:'passage',slot:0,verb:'Listen',start:'a',nodes:{
    a:{text:g=>({100:'You have to put your hand on it to know that it is running.',110:'Silent, and painted. Someone has hung a small sign on it: "RETIRED".',120:'There is a steel cap, with a Goldwell stamp. It is very clean.',130:'It runs easily, with a third less to do. It ought to sound better than it does.'})[ms(g)]||(ms(g)>=60?'Tock. Tock. A gap. Tock. The housing is too hot to touch. Yau has chalked dates on the wall beside it, closer and closer together. After the last one, he has just drawn a line.':'A pump the size of a goat, bolted to the floor, shaking. It goes tock, tock, and then there is a gap.'),options:[{text:'Lay your ear against the wall.',if:g=>ms(g)===60,to:'b'},{text:'Check it over properly.',if:g=>ms(g)===60&&g.bg==='electrician',to:'c'},{text:'Leave it be.',end:true}]},
    b:{text:'You can hear it now, a dry grinding under each beat. It has weeks, not months. It can be mended, with a bearing and money. The city mains could replace it. Someone would buy the well. Or you could shut the green valve, and Fook On would pay for everyone. Whatever it is, it shouldn\'t be decided by one person in a passage. Miss Ng, in the square, calls the meetings.',do:g=>adv(g,M,70),options:[{text:'(Step back.)',end:true}]},
    c:{text:'The bolts are sound. The motor is sound. It\'s one bearing, worn egg-shaped, and it\'s cooking everything near it. That is weeks. You could fit a new one yourself, with Kwok swearing at the other end. Or there is the mains, or a buyer, or the green valve. Miss Ng, in the square, calls the meetings.',do:g=>{adv(g,M,70);g.addLike('kwok',5)},options:[{text:'(Step back.)',end:true}]}}},
  shrine:{name:'Passage shrine',look:'shrine',place:'passage',slot:1,verb:'Look',start:'a',nodes:{a:{text:'A small red shrine, two oranges, and a saucer of coins. A card says, "For whoever is short. Take two, put back when you can." The handwriting is Yau\'s.',options:[{text:'Take two dollars.',if:g=>g.flag('shrine')!==g.day&&g.money<10,to:'b'},{text:'Leave two dollars.',if:g=>g.money>=2&&!g.flag('gave'),to:'c'},{text:'Leave it.',end:true}]},b:{text:'You take two. Nobody sees, apart from the oranges.',do:g=>{if(g.flag('shrine')!==g.day){g.setFlag('shrine',g.day);g.earn(2)}}},c:{text:'The coins click. Behind you a porter you have never met says, "Evening," as though you had been introduced.',do:g=>{if(!g.flag('gave')&&g.pay(2)){g.setFlag('gave');for(const n of['kwok','lau','bing','cheung'])g.addLike(n,3)}}}}},
  notice:{name:'Notice board',look:'notice',place:'square',slot:0,verb:'Read',node:{text:g=>({80:'"MEETING. WATER. EVERYONE. This means you." The bell is hanging next to it.',100:'"PUMP ROTA. If you cannot do your day, SWAP. Do not simply hide. P. S. Ng." Eleven signatures, and one drawing of a pigeon.',110:'"METER READING, TUESDAY. Please have your number ready." Under it, in pencil: "And your number is?"',120:'"TRUCK 6 AND 6." "ROOM TO LET." "ROOM TO LET." "ROOM TO LET, SOME FURNITURE, ONE CAT."',130:'"FOOK ON BUCKET LINE, SATURDAY. Bring arms." There are more names on it than you expected.'})[ms(g)]||'"LESSONS, 8 TO 12, BRING OWN CHALK." "LOWER YOUR WASHING." "NO, YOU LOWER YOURS."'+(g.stage('nine')<20?' "LOST, one pale pigeon, proud. See Mak, Fook On roof."':'')}},
  radio:{name:'Tea house radio',look:'radio',place:'tea',slot:0,verb:'Listen',node:{text:g=>open(g)?'A man is reading out a report on the city reservoirs, which are full. The whole room listens to that politely.':'Horse racing, then an opera, then both. A sign on it says, "DO NOT IMPROVE THE RECEPTION".'}},
  cat:{name:'Lobby cat',look:'cat',place:'lobbyC',slot:0,verb:'Greet',node:{text:g=>g.day%2?'A grey cat, asleep on Raymond Pang\'s sample case. It opens one eye, decides that you are not a fish, and closes it.':'The cat has moved to the exact spot where you need to put your foot. It knows.'}},
  returned:{name:'Bundle of letters',look:'parcel',place:'C3',slot:0,verb:'Look',node:{text:g=>g.stage('letters')>=60?'The bundle has gone. There is a clean square in the dust, and a new bottle of ink.':g.stage('letters')>=30?'Forty-one letters in Cheung\'s big, careful capitals, every one stamped NOT KNOWN. Not one of them has been opened. Szeto did not read them either.':'A bundle of envelopes tied with string, and pushed behind the dictionaries. You can see one corner of a stamp: NOT KNOWN AT.'}},
};

/* ---------- talk on the stairs ---------- */
const r=(a,b,text)=>({if:g=>ms(g)>=a&&ms(g)<=b,text}),qs=(q,n,text)=>({if:g=>g.stage(q)===n,text});
const rumours=[
  r(0,20,'Old Yau\'s flat has got somebody in it. A relative. They say the tap was the first thing they shouted at.'),
  r(0,30,'The third floor hasn\'t had water since Tuesday. The third floor says it\'s the second floor. The second floor isn\'t speaking.'),
  r(20,50,'Somebody\'s been up on the roofs, following a pipe about. I\'d have told them which pipe, if they\'d asked. I\'d have been wrong.'),
  r(40,60,'Did you ever wonder how Mrs Leung washes all that fish? I did. Then she gave me some fish, and I stopped.'),
  r(50,70,'Yau wrote down everybody\'s water. Everybody\'s. I\'m not worried. How far back does it go, do you know?'),
  r(60,80,'The pump\'s got a cough. My uncle had a cough like that, and he lived for years. In another building.'),
  r(60,80,'There\'s a woman from the Water Department on Jade Mansion, counting. When they count you, you\'ve got to exist.'),
  r(70,80,'Goldwell are paying two hundred a flat. My brother-in-law wants to know if a cupboard counts as a flat. He lives in one.'),
  r(70,80,'Lo has been seen looking at the fund tin. Just looking. He sighed at it.'),
  r(80,80,'I\'m going to the meeting to hear both sides, and shout at one of them.'),
  r(100,100,'I\'m on the pump rota. Wednesdays. I\'ve told everyone at work I have an engagement.'),
  r(100,100,'It\'s so quiet, the new bearing, that people keep going down to check on it. Bing\'s sold them all soup.'),
  r(110,110,'I got a letter. To me, here! It was a bill. I\'ve shown it to everybody.'),
  r(110,110,'They\'ve given our stair a number. My wife says we\'ve gone up in the world, and by the same number of stairs.'),
  r(120,120,'We\'ve taken a place across the road. It\'s got a lift. I stood in it for a while. Nobody I knew got in.'),
  r(120,120,'Mrs Pang on two won\'t go. She told the truck driver he\'s got a nice face for a thief.'),
  r(130,130,'My sister lives in Fook On. She hasn\'t said anything about it. That\'s how I know.'),
  r(130,130,'I did the bucket line on Saturday. Four floors. Nobody talked much. I\'m going again.'),
  qs('kite',10,'There\'s a kite on the Jade Mansion aerial. My neighbour gets two channels at once, and he\'s started to follow the plot.'),
  qs('nine',10,'Mak\'s lost his best pigeon. If you see it, be respectful. It\'s won things.'),
  qs('nine',50,'Mak was on the Lucky Court stairs, in a clean shirt, with a bag of seed. I said good morning. He said it was about a bird.'),
  {if:g=>g.stage('lights')>=30,text:'The lights in Fook On stay on now. I saw my own landing for the first time since spring. I\'ve been apologising to it.'},
  {if:g=>g.stage('lights')<10,text:'Fook On\'s stairs go dark every night at nine. Ask Cheung on the door about it. Bring a candle, and wake him first.'},
  qs('letters',60,'A bus driver walked into Fook On and hugged the watchman. The watchman checked his pass first.'),
  qs('cert',40,'The dentist is studying for something. He asked me to describe my own molars, and marked me on it.'),
  qs('fund',50,'So Lo lent it all out, and never said. I\'m furious. I\'d have asked him for some.'),
  {text:'They say you can cross the whole of Kam Shing on the roofs. You can. They don\'t say about the washing lines.'},
];
const small={byJob:{
  'Water carrier':['Two buckets, four floors, eleven times. Ask me what I dream about. Stairs.','Full up, empty down. Life\'s simple if you don\'t spill it.','When the taps run I\'m out of work, and when they don\'t I\'m out of breath.'],
  'Rubbish collector':['You learn a lot from what people throw out. Your building eats too much toast.','I found a trombone once. I put it back. Somebody might have been having a bad day.'],
  'Rent collector':['Nobody\'s ever in. I\'ve had full conversations with doors.','I live here as well, you know. I collect from myself on Fridays, and I\'m often late.'],
  'Schoolteacher':['Miss Ng does the mornings, I do the evenings. She gets the ones who are awake.','A boy told me today that a triangle is a square that gave up. I\'ve given him full marks.'],
  'Electrician':['See that knot of wires? I know what three of them do. The rest I leave alone, and they leave me alone.','If it hums, it\'s fine. If it stops humming, run.'],
  'Postal worker':['The addresses here are poems. "Third door after the smell of varnish." And I found it.','I\'ve delivered to a staircase, a barber\'s chair, and a man called "Him With The Ladder".'],
  'Seamstress':['Lai-fong, on three, does collars. I do cuffs. We\'ve never met the person who does the middles.','Your hem\'s coming down. I wasn\'t looking, my eyes do it by themselves.'],
  'Porter':['A wardrobe, to the fourth floor. It wouldn\'t go round the landing, so now the landing has a wardrobe.','Never carry a mattress on your own. You\'ll lose an argument with it.'],
  'Fortune teller':['You\'re going to climb some stairs. That\'s two dollars. No? It was worth a try.','I tell people to drink more water and ring their mother. They come back amazed.'],
  'Night watchman':['Cheung\'s got the easy door. Mine sticks, so I have to be awake for it.','All\'s well. I say that every hour. One night I\'d like to be asked for details.'],
  'Student':['I\'m doing algebra on the stairs, because there\'s a bulb. When the bulb goes, I\'ll do history.','Is it true there\'s a school with a door?'],
  'Cook':['I make forty dinners in a kitchen the size of a wardrobe. When someone wants salt, I have to step outside.','Taste first, then salt, then an apology.'],
  'Locksmith':['Most people here don\'t lock up. They call me when a door jams because it was never shut.','I made a key for Old Yau, once. He sent it back with a note: "Loose by a hair." He was right, too.'],
  'Nurse':['I do nights at the hospital and mornings on this stair. The stair\'s the busier one.','Drink something. No, water. No, boiled water.'],
  'Tea house keeper':['Sit, sit. If you order nothing, order it quietly.','I know who takes sugar in this city, and who says they don\'t.'],
  'Dentist':['Does it hurt when you bite? Then I\'ll see you on Thursday.','You\'re smiling with your mouth shut. I notice these things.'],
  'Herbalist':['This one is for sleep, this one is for joints, and this one is parsley.','Come back if it gets worse, and tell me if it gets better. Nobody ever tells me that.'],
  'Shopkeeper':['I sell a bit of everything, and a lot of string.','You can pay tomorrow. I write it down, mind. I\'m trusting, I\'m not careless.'],
  'Metalworker':['Mind the sparks. They\'re friendly, but they jump up.','I made that handrail. And that one. Not that one, that one\'s a disgrace.'],
  'Tailor':['One shoulder\'s lower than the other. Parcels, or worry?','I\'ve cut a suit for a man I have never seen standing up.'],
  'Food cart owner':['Eat it while it\'s hot. Talk while it\'s hot, too.','Everyone\'s in a hurry until they smell the onions.'],
},any:['Mind the drip. It moves.','You\'re the flat on two, aren\'t you? He was quiet as well.','If you\'re lost, go up until you see sky, and start again.','Somebody on this stair is frying ginger. I\'m going to find out who, and be kind to them.','I was born on the fourth floor, and I\'ve worked my way down.','There\'s a short cut through there. It\'s longer, but it\'s nicer.','Is it raining, or is it plumbing?','My mother says never trust a dry ceiling.','You get used to the dark, and the noise. I haven\'t got used to the quiet, on the days we get it.','Watch the third step. We all know about it. Nobody\'s ever going to fix it.']};

export default {title:'Kam Shing',
  intro:['The letter was four lines long. It said that Yau Tak-shing, your great-uncle, had died in the spring, and that he had left you a flat on the second floor of Lucky Court, in Kam Shing. It said, "Here is the key. It sticks." You had met him once, at a wedding, where he spent the evening looking at the radiators.',
    'So here you are, at dusk, with one bag and a brass key. Kam Shing is a dozen buildings that have leaned on each other for so long that they have become one. Every window is lit. Water ticks somewhere behind every wall.',
    'You have been up to the flat already. The key sticks, the bed is made, and the kettle has a label on it. You turned the tap to fill it. The tap coughed at you, and gave you nothing. On the way back down, a neighbour said, "Ask Kwok. He\'s in the lobby. He\'ll say it\'s the washers."'],
  start:g=>{g.give('flatkey');g.setStage(M,10)},
  backgrounds:[
    {id:'electrician',name:'Wire-puller',desc:'You ran cable through half the new towers in town. You can read a scorch mark, and you own your own spanner. Conversation is harder to test for faults.',skills:{talk:1,wits:3,nimble:3,craft:5},items:{fusewire:2,spanner:1},money:25},
    {id:'courier',name:'Parcel runner',desc:'Four years of other people\'s boxes, and never the lift. You are quick, you are polite, and you know that every building has a second way in.',skills:{talk:3,wits:2,nimble:5,craft:2},items:{noodles:1,torch:1},money:30},
    {id:'clerk',name:'Ledger clerk',desc:'You kept the books for a shipping office, until the ships stopped. Columns of figures tell you things, and so do people who won\'t show them to you.',skills:{talk:3,wits:6,nimble:1,craft:2},items:{abacus:1},money:40},
    {id:'hawker',name:'Market hawker',desc:'You sold umbrellas in the dry season and fans in the wet one. You know what a slate is, what a smile costs, and when a person has the money after all.',skills:{talk:5,wits:3,nimble:2,craft:2},items:{teatin:2,birdseed:1},money:55},
    {id:'nurse',name:'Trainee nurse',desc:'Two years on the wards, and one long argument with a matron. You notice how people stand. They tell you things they haven\'t told their families.',skills:{talk:3,wits:4,nimble:2,craft:3},items:{bandage:2,syrup:1},money:25},
  ],items,quests,npcs,objects,rumours,small};
