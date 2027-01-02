import sys; sys.path.insert(0,'.')
import chess; from checklib import check
L=[]; R,Y,G='rgba(232,64,44,.72)','#dbc34c','rgba(88,190,110,.72)'; RD,GR='#f8553f','#58be6e'
TT={1:'Saamne wale ki chaal na dekhna',2:'Rani ko jaldi nikaalna',3:'Castling mein deri',4:'Opening ratna, samajhna nahi',5:'Do mohron se hamla',6:'Bina soche mohre badalna',7:'Har free pyaada khaana',8:'Jeette hue dheele padna',9:'Endgame ko ignore karna',10:'Haar ke baad seedha agla game'}
def u(s,fen=None):   # SAN -> uci list
    b=chess.Board(fen) if fen else chess.Board(); o=[]
    for m in s.split(): mv=b.push_san(m); o.append(mv.uci())
    return o
def l(text,tts,pre,mv='',at=(),no=None,fen=None,pause=0,mark=None,who='N',**k):
    """pre: moves already on the board (SAN), mv: moves played in this line (SAN), at: when each lands"""
    b=chess.Board(fen) if fen else chess.Board(); P=u(pre,fen)
    for x in P: b.push_uci(x)
    M=u(pre+' '+mv,fen)[len(P):]; san=mv.split(); mk={M[san.index(a)]:s for a,s in (mark or {}).items()}
    sc=dict(type='board',fen=b.fen(),moves=[[m,a] for m,a in zip(M,at)],mark=mk,**k); assert len(M)==len(at),(text,M,at)
    if fen: sc['base']=fen; sc['pre']=P
    else: sc['from_start']=P
    if no: sc.update(no=no,title=TT[no])
    L.append(dict(who=who,text=text,tts=tts,pause=pause,scene=sc))
def joke(who,text,tts,name,step,pause=0): L.append(dict(who=who,text=text,tts=tts,pause=pause,scene=dict(type='joke',joke=name,step=step,moves=[])))

# ---------- open ----------
l("1500 tak jaane ke liye, bees chaal aage sochna zaroori nahi. Bas das galtiyan band karni hain.","पंद्रह सौ तक जाने के लिए, बीस चाल आगे सोचना ज़रूरी नहीं। बस दस ग़लतियाँ बंद करनी हैं।",'','e4 e5 Nf3 Nc6',(.08,.24,.44,.62),title='1500 tak jaldi kaise pahunche',sub='10 galtiyan, jo rating rok leti hain')
l("Aur inme se teesri aur saatvi galti, lagbhag har game mein dikhti hai.","और इनमें से तीसरी और सातवीं ग़लती, बहुत सारे गेम में दिखती है।",'e4 e5 Nf3 Nc6',title='1500 tak jaldi kaise pahunche',sub='10 galtiyan, jo rating rok leti hain')
# ---------- 1 ----------
A='e4 e5 Nf3 Nc6'; B=A+' Bc4 Nf6'; C=B+' Ng5'
l("Pehli galti. Apni chaal mein itna kho jaana, ki saamne wale ki chaal dekhna hi bhool gaye.","पहली ग़लती। अपनी चाल में इतना खो जाना, कि सामने वाले की चाल देखना ही भूल गए।",A,'Bc4 Nf6',(.3,.62),1)
l("Safed ka ghoda g5 pe aaya. Kaale ne socha, pyaade se bhaga deta hoon.","सफ़ेद का घोड़ा g5 पे आया। काले ने सोचा, प्यादे से भगा देता हूँ।",B,'Ng5 h6',('g5','pyaade'),1,mark={'h6':'??'},badge=['h6','??','bhaga'])
l("Par usne ye nahi poocha, ki ghoda aaya kyun tha. Ghoda f7 pe. Rani aur haathi, dono pe fork.","पर उसने ये नहीं पूछा, कि घोड़ा आया क्यों था। घोड़ा f7 पे। रानी और हाथी, दोनों पे फोर्क।",C+' h6','Nxf7',('f7',),1,arrows=[['f7','d8','rani',None,RD],['f7','h8','haathi',None,RD]],pause=.25)
Q3=[['Check?','check'],['Mohra kat raha hai?','mohra'],['Agli chaal mein kya?','agli']]; on=lambda p:[[s,0] for s,_ in p]
l("Toh har chaal se pehle, teen sawaal. Kya check aa raha hai? Kya koi mohra kat raha hai? Aur agli chaal mein, wo kya karna chahta hai?","तो हर चाल से पहले, तीन सवाल। क्या चेक आ रहा है? क्या कोई मोहरा कट रहा है? और अगली चाल में, वो क्या करना चाहता है?",C,no=1,pts=Q3,hl=[['f7',R,'chahta']],arrows=[['g5','f7','chahta',None,RD],['c4','f7','chahta',None,RD]])
l("Ab jawaab dikh jaayega. f7 pe do hamle hain. Toh pyaada d5 pe, aur oont ka raasta band.","अब जवाब दिख जाएगा। f7 पे दो हमले हैं। तो प्यादा d5 पे, और ऊँट का रास्ता बंद।",C,'d5',('d5',),1,mark={'d5':'!'},pts=on(Q3),badge=['d5','!','oont'],arrows=[['g5','f7','hamle','toh',RD],['c4','f7','hamle','toh',RD]],pause=.4)
l("Bilkul sadak paar karne jaisa. Pehle dono taraf dekho, phir kadam rakho. Bas teen second lagte hain.","बिल्कुल सड़क पार करने जैसा। पहले दोनों तरफ़ देखो, फिर क़दम रखो। बस तीन सेकंड लगते हैं।",C+' d5',no=1,pts=on(Q3),pause=.45)
# ---------- 2 ----------
W='e4 e5 Qh5 Nc6 Bc4 g6 Qf3 Nf6'
l("Doosri galti. Rani ko jaldi bahar nikaal dena. Sabko lagta hai, chaar chaal mein checkmate ho jaayega.","दूसरी ग़लती। रानी को जल्दी बाहर निकाल देना। सबको लगता है, चार चाल में चेकमेट हो जाएगा।",'','e4 e5 Qh5 Nc6 Bc4',(.06,.16,'bahar','lagta','checkmate'),2,pause=.15)
l("Kaala g6 khelta hai, rani bhaagi. Ghoda f6, hamla phir ruk gaya. Rani phir hamla karne b3 pe gayi.","काला g6 खेलता है, रानी भागी। घोड़ा f6, हमला फिर रुक गया। रानी फिर हमला करने b3 पे गई।",'e4 e5 Qh5 Nc6 Bc4','g6 Qf3 Nf6 Qb3',('g6','bhaagi','f6','b3'),2,mark={'Qb3':'??'},badge=['b3','??','gayi'])
l("Aur ab ghoda d4 pe. Rani bhi nishaane pe, aur c2 pe fork bhi. Safed ki rani teen baar chali, aur kaale ne aaram se apne ghode nikaal liye.","और अब घोड़ा d4 पे। रानी भी निशाने पे, और c2 पे फोर्क भी। सफ़ेद की रानी तीन बार चली, और काले ने आराम से अपने घोड़े निकाल लिए।",W+' Qb3','Nd4',('d4',),2,arrows=[['d4','b3','nishaane',None,RD],['d4','c2','c2',None,RD]])
l("Aur agar saamne wala rani jaldi nikaale, toh daro mat. Har chaal mein uspe hamla karo, aur saath mein apna ek mohra bahar laao.","और अगर सामने वाला रानी जल्दी निकाले, तो डरो मत। हर चाल में उसपे हमला करो, और साथ में अपना एक मोहरा बाहर लाओ।",W+' Qb3 Nd4',no=2,hl=[['f6',G,'mohra'],['d4',G,'mohra']])
l("Rule yaad rakho. Pehle pyaade, phir ghode aur oont, phir castling. Rani sabse baad mein.","रूल याद रखो। पहले प्यादे, फिर घोड़े और ऊँट, फिर कैसलिंग। रानी सबसे बाद में।",A+' Bc4 Bc5 O-O',no=2,pts=[['Beech ke pyaade','pyaade'],['Ghode aur oont','ghode'],['Castling','castling'],['Phir rani','rani']],pause=.4)
# ---------- 3 ----------
LG='e4 e5 Nf3 d6 Bc4 Bg4 Nc3'
l("Teesri galti. Castling mein deri. Ye kaala raja dekho. Abhi tak beech mein khada hai.","तीसरी ग़लती। कैसलिंग में देरी। ये काला राजा देखो। अभी तक बीच में खड़ा है।",LG,'g6',(.42,),3,mark={'g6':'?'},hl=[['e8',Y,'beech']])
l("Safed ka ghoda e5 ka pyaada kha leta hai. Kaala khush. Peeche toh rani khuli hai!","सफ़ेद का घोड़ा e5 का प्यादा खा लेता है। काला ख़ुश। पीछे तो रानी खुली है!",LG+' g6','Nxe5',('pyaada',),3,arrows=[['g4','d1','rani',None,RD]])
l("Oont ne rani kha li. Aur ab dekho. Oont f7 pe, check. Raja aage bhaaga. Ghoda d5 pe. Checkmate.","ऊँट ने रानी खा ली। और अब देखो। ऊँट f7 पे, चेक। राजा आगे भागा। घोड़ा d5 पे। चेकमेट।",LG+' g6 Nxe5','Bxd1 Bxf7+ Ke7 Nd5#',('kha','f7','bhaaga','d5'),3,mark={'Bxd1':'??'},stamp='checkmate',sy=.685,pause=.9)
l("Rani free nahi thi. Raja beech mein tha, isliye teen chhote mohre hi kaafi the.","रानी फ्री नहीं थी। राजा बीच में था, इसलिए तीन छोटे मोहरे ही काफ़ी थे।",LG+' g6 Nxe5 Bxd1 Bxf7+ Ke7 Nd5#',no=3,hl=[['d5',G,'teen'],['e5',G,'teen'],['f7',G,'teen']],pause=.2)
joke('N',"Castling nahi ki, matlab raja ka ghar khula chhod diya. Phir ghoda kuch aise aata hai.","कैसलिंग नहीं की, मतलब राजा का घर खुला छोड़ दिया। फिर घोड़ा कुछ ऐसे आता है।",'gate',0)
joke('G',"Bhaiya, bell toh baja dete!","भैया, बेल तो बजा देते!",'gate',1,.1)
joke('H',"Bell gate pe thi. Main gate se aaya hi nahi.","बेल गेट पे थी। मैं गेट से आया ही नहीं।",'gate',2,.7)
l("Toh pehli das chaal mein castling kar lo. Game shuru hone se pehle, ghar band.","तो पहली दस चाल में कैसलिंग कर लो। गेम शुरू होने से पहले, घर बंद।",A+' Bc4 Bc5','O-O Nf6 d3 O-O',(.12,.32,.48,.7),3,pts=[['10 chaal se pehle castling','pehli']],pause=.4)
l("Aur agar uska raja beech mein atka hai, toh beech ke pyaade kholo. Raasta khulega, toh tumhare haathi aur rani kaam pe lag jaayenge.","और अगर उसका राजा बीच में अटका है, तो बीच के प्यादे खोलो। रास्ता खुलेगा, तो तुम्हारे हाथी और रानी काम पे लग जाएँगे।",A+' Bc4 Bc5 O-O Nf6 d3 O-O',no=3,pts=[['10 chaal se pehle castling',0],['Uska raja beech mein? Beech kholo','kholo']],pause=.5)
# ---------- 4 ----------
S='e4 e5 Nf3 Nc6 Bc4'
l("Chauthi galti. Opening ratna, par samajhna nahi. Tumne das chaal yaad ki. Aur saamne wale ne teesri chaal hi alag khel di.","चौथी ग़लती। ओपनिंग रटना, पर समझना नहीं। तुमने दस चाल याद की। और सामने वाले ने तीसरी चाल ही अलग खेल दी।",S,'Nd4',('alag',),4)
l("Ab dimaag khaali. e5 ka pyaada free dikha, ghode ne kha liya. Aur kaale ki rani g5 pe aa gayi.","अब दिमाग़ ख़ाली। e5 का प्यादा फ्री दिखा, घोड़े ने खा लिया। और काले की रानी g5 पे आ गई।",S+' Nd4','Nxe5 Qg5',('kha','g5'),4,mark={'Nxe5':'?'},arrows=[['g5','e5','aa',None,RD],['g5','g2','aa',None,RD]])
l("Safed f7 pe fork marta hai. Rani g2 pe. Haathi bhaaga. Rani ka check. Oont beech mein aaya, aur ghoda f3 pe. Checkmate.","सफ़ेद f7 पे फोर्क मारता है। रानी g2 पे। हाथी भागा। रानी का चेक। ऊँट बीच में आया, और घोड़ा f3 पे। चेकमेट।",S+' Nd4 Nxe5 Qg5','Nxf7 Qxg2 Rf1 Qxe4+ Be2 Nf3#',('fork','g2','bhaaga','check','aaya','f3'),4,mark={'Nxf7':'??','Be2':'??'},stamp='checkmate',sy=.31,pause=.9)
l("Agar chaal ratne ki jagah wajah pata hoti, toh jawaab aasaan tha. Ghoda badlo, aur castling kar lo. Engine safed ke saath hai.","अगर चाल रटने की जगह वजह पता होती, तो जवाब आसान था। घोड़ा बदलो, और कैसलिंग कर लो। इंजन सफ़ेद के साथ है।",S+' Nd4','Nxd4 exd4 O-O',('badlo','aur','castling'),4,pts=[['Beech pe kabza','wajah'],['Mohre bahar','jawaab'],['Raja safe','castling']],pause=.4)
# ---------- 5 ----------
F='e4 e5 Nf3 Nc6 Bc4 Bc5 O-O Nf6 d3 O-O'
l("Paanchvi galti. Do mohron se hamla. Ghoda g5 pe, aur f7 pe do nishaane. Dekhne mein mast lagta hai.","पाँचवीं ग़लती। दो मोहरों से हमला। घोड़ा g5 पे, और f7 पे दो निशाने। देखने में मस्त लगता है।",F,'Ng5',('g5',),5,arrows=[['g5','f7','nishaane',None,RD],['c4','f7','nishaane',None,RD]])
l("Phir hum f7 pe sab kuch badal dete hain. Ghoda gaya, haathi aaya. Oont gaya, raja ne kha liya.","फिर हम f7 पे सब कुछ बदल देते हैं। घोड़ा गया, हाथी आया। ऊँट गया, राजा ने खा लिया।",F+' Ng5','h6 Nxf7 Rxf7 Bxf7+ Kxf7',(.1,'badal','haathi','oont','raja'),5,mark={'Nxf7':'?'})
l("Ganit lagao. Ek oont aur ek ghoda diya, chhah point. Ek haathi aur ek pyaada mila, chhah point. Barabar lagta hai na?","गणित लगाओ। एक ऊँट और एक घोड़ा दिया, छह पॉइंट। एक हाथी और एक प्यादा मिला, छह पॉइंट। बराबर लगता है ना?",F+' Ng5 h6 Nxf7 Rxf7 Bxf7+ Kxf7',no=5,pts=[['Diya: oont + ghoda = 6','diya'],['Mila: haathi + pyaada = 6','mila']])
l("Par engine dekho, kaala do point aage hai. Kyunki opening mein do chhote mohre, haathi se zyada kaam karte hain.","पर इंजन देखो, काला दो पॉइंट आगे है। क्योंकि ओपनिंग में दो छोटे मोहरे, हाथी से ज़्यादा काम करते हैं।",F+' Ng5 h6 Nxf7 Rxf7 Bxf7+ Kxf7',no=5,pts=[['Diya: oont + ghoda = 6',0],['Mila: haathi + pyaada = 6',0]],hl=[['f6',Y,'chhote'],['c6',Y,'chhote'],['c5',Y,'chhote']])
l("Hamla tab karo, jab kam se kam teen mohre saath hon. Akela hero sirf film mein jeetta hai.","हमला तब करो, जब कम से कम तीन मोहरे साथ हों। अकेला हीरो सिर्फ़ फ़िल्म में जीतता है।",F,'c3',('teen',),5,pts=[['Hamla = 3 ya zyada mohre','teen']],pause=.4)
# ---------- 6 ----------
TR='6k1/p4pp1/1p2q2p/8/8/7P/PP2QPP1/3R2K1 w - - 0 1'
l("Chhathi galti. Bina soche mohre badalna. Isme ek hi sawaal hai. Aage kaun hai?","छठी ग़लती। बिना सोचे मोहरे बदलना। इसमें एक ही सवाल है। आगे कौन है?",'',no=6,fen=TR)
l("Yahan safed ke paas ek haathi zyada hai. Toh rani badal lo. Ab kaale ke paas hamle ke liye kuch bacha hi nahi.","यहाँ सफ़ेद के पास एक हाथी ज़्यादा है। तो रानी बदल लो। अब काले के पास हमले के लिए कुछ बचा ही नहीं।",'','Qxe6 fxe6',('badal','ab'),6,fen=TR,hl=[['d1',G,'haathi','toh']],pts=[['Aage ho: mohre badlo','badal']])
l("Phir haathi saatvi row mein ghusta hai, aur pyaade ginta hai. Aage ho, toh mohre badlo. Peeche ho, toh mohre bachao, aur game uljhao.","फिर हाथी सातवीं रो में घुसता है, और प्यादे गिनता है। आगे हो, तो मोहरे बदलो। पीछे हो, तो मोहरे बचाओ, और गेम उलझाओ।",'Qxe6 fxe6','Rd7',('ghusta',),6,fen=TR,pts=[['Aage ho: mohre badlo',0],['Peeche ho: mohre bachao','peeche']],arrows=[['d7','a7','ginta','aage#2',RD]],pause=.4)
# ---------- 7 ----------
E='d4 d5 c4 e6 Nc3 Nf6 Bg5 Nbd7 cxd5 exd5'
l("Saatvi galti. Har free pyaade ko kha lena. d5 ka pyaada dekho. Ghoda usko bacha raha hai, par wo ghoda rani ke aage pin hai.","सातवीं ग़लती। हर फ्री प्यादे को खा लेना। d5 का प्यादा देखो। घोड़ा उसको बचा रहा है, पर वो घोड़ा रानी के आगे पिन है।",E,no=7,hl=[['d5',Y,'d5']],arrows=[['f6','d5','bacha','par',GR],['g5','d8','pin',None,RD]])
l("Toh pyaada free hua na? Ghode ne kha liya.","तो प्यादा फ्री हुआ ना? घोड़े ने खा लिया।",E,'Nxd5',('kha',),7,mark={'Nxd5':'??'},pause=.2)
joke('N',"Ruko. Ye free pyaada nahi, rishtedaar ke ghar ka aakhri samosa hai.","रुको। ये फ्री प्यादा नहीं, रिश्तेदार के घर का आख़री समोसा है।",'samosa',0)
joke('H',"Le lo, le lo! Apna hi ghar samjho.","ले लो, ले लो! अपना ही घर समझो।",'samosa',1)
joke('G',"Pakka? Free hai?","पक्का? फ्री है?",'samosa',2)
joke('H',"Haan haan! Bas, bartan tum dho dena.","हाँ हाँ! बस, बर्तन तुम धो देना।",'samosa',3,.9)
l("Ab bartan dekho. Kaale ne ghoda kha liya, rani chhod di. Safed ne rani le li. Aur oont b4 se check.","अब बर्तन देखो। काले ने घोड़ा खा लिया, रानी छोड़ दी। सफ़ेद ने रानी ले ली। और ऊँट b4 से चेक।",E+' Nxd5','Nxd5 Bxd8 Bb4+',('kha','le','b4'),7)
l("Rani ko beech mein aana hi padega. Kaale ne apni rani wapas le li. Hisaab? Ek pyaade ke chakkar mein poora ghoda gaya.","रानी को बीच में आना ही पड़ेगा। काले ने अपनी रानी वापस ले ली। हिसाब? एक प्यादे के चक्कर में पूरा घोड़ा गया।",E+' Nxd5 Nxd5 Bxd8 Bb4+','Qd2 Bxd2+ Kxd2 Kxd8',('beech','wapas','hisaab','ek'),7,pts=[['Mila: 1 pyaada','ek'],['Gaya: 1 ghoda','ghoda']])
l("Koi cheez free dikhe, toh pehle poocho. Isne ye chhoda kyun?","कोई चीज़ फ्री दिखे, तो पहले पूछो। इसने ये छोड़ा क्यों?",E,no=7,hl=[['d5',Y,0]],pts=[['Free hai? Chhoda kyun?','chhoda']],pause=.45)
# ---------- 8 ----------
ST='7k/4Q3/8/4K3/8/8/8/8 w - - 0 1'
l("Aathvi galti. Jeette hue dheele pad jaana. Safed ke paas poori rani hai. Ab kya hi galat ho sakta hai?","आठवीं ग़लती। जीतते हुए ढीले पड़ जाना। सफ़ेद के पास पूरी रानी है। अब क्या ही ग़लत हो सकता है?",'',no=8,fen=ST)
l("Rani f7 pe. Raja ke saare khaane band. Par check nahi hai. Stalemate. Poora game jeeta, aur mila aadha point.","रानी f7 पे। राजा के सारे खाने बंद। पर चेक नहीं है। स्टेलमेट। पूरा गेम जीता, और मिला आधा पॉइंट।",'','Qf7',('f7',),8,fen=ST,mark={'Qf7':'??'},badge=['f7','??','stalemate'],hl=[['g8',R,'saare'],['g7',R,'saare'],['h7',R,'saare']],pause=.4)
l("Sahi tareeka. Jaldi mat karo, pehle apna raja paas lao. Kaale ke paas chaal hai, toh stalemate nahi. Aur ab rani g7 pe, checkmate.","सही तरीक़ा। जल्दी मत करो, पहले अपना राजा पास लाओ। काले के पास चाल है, तो स्टेलमेट नहीं। और अब रानी g7 पे, चेकमेट।",'','Kf6 Kg8 Qg7#',('paas','chaal','g7'),8,fen=ST,pts=[['Uske paas chaal bachi hai?','chaal'],['Tabhi aage badho','ab']],pause=.4)
# ---------- 9 ----------
K1='4k3/8/4K3/4P3/8/8/8/8 w - - 0 1'; K2='4k3/8/4P3/4K3/8/8/8/8 w - - 0 1'
l("Nauvi galti. Endgame ko ignore karna. In dono position mein farak batao. Pehli mein raja aage, pyaada peeche.","नौवीं ग़लती। एंडगेम को इग्नोर करना। इन दोनों पोज़िशन में फ़र्क़ बताओ। पहली में राजा आगे, प्यादा पीछे।",'',no=9,fen=K1,hl=[['e6',G,'raja']])
l("Raja raasta saaf karta hai, aur pyaada aaram se chalta hai. Ab isko koi rok nahi sakta. Rani banegi.","राजा रास्ता साफ़ करता है, और प्यादा आराम से चलता है। अब इसको कोई रोक नहीं सकता। रानी बनेगी।",'','Kd6 Kd8 e6 Ke8 e7 Kf7 Kd7',(.06,.18,.3,.42,.54,.66,.78),9,fen=K1,pts=[['Raja aage = jeet','banegi']],arrows=[['e7','e8','banegi',None,GR]])
l("Ab doosri. Wahi mohre, bas pyaada aage, aur raja peeche. Engine bolta hai, zero.","अब दूसरी। वही मोहरे, बस प्यादा आगे, और राजा पीछे। इंजन बोलता है, ज़ीरो।",'',no=9,fen=K2,hl=[['e6',R,'pyaada']],pts=[['Raja aage = jeet',0],['Pyaada aage = draw','zero']])
l("Kitna bhi dhakka lagao. Kaala raja saamne khada rahega. Aur aakhir mein, stalemate.","कितना भी धक्का लगाओ। काला राजा सामने खड़ा रहेगा। और आख़िर में, स्टेलमेट।",'','Kd6 Kd8 e7+ Ke8 Ke6',(.1,.26,.42,.58,'stalemate'),9,fen=K2,pts=[['Raja aage = jeet',0],['Pyaada aage = draw',0]],pause=.3)
l("Ek khaane ka farak, aur poora point gaya. Isliye hafte mein ek din, sirf endgame.","एक खाने का फ़र्क़, और आधा पॉइंट गया। इसलिए हफ़्ते में एक दिन, सिर्फ़ एंडगेम।",'',no=9,fen=K1,pts=[['Raja aage = jeet',0],['Pyaada aage = draw',0],['Hafte mein 1 din endgame','hafte']],pause=.4)
l("Yaad rakhne ka tareeka. Raja pyaade ka driver hai, passenger nahi. Driver hamesha aage baithta hai.","याद रखने का तरीक़ा। राजा प्यादे का ड्राइवर है, पैसेंजर नहीं। ड्राइवर हमेशा आगे बैठता है।",'',no=9,fen=K1,hl=[['e6',G,'driver']],pts=[['Raja aage = jeet',0],['Pyaada aage = draw',0],['Hafte mein 1 din endgame',0]],pause=.45)
# ---------- 10 ----------
l("Aur dasvi galti, jo sabse zyada rating khaati hai. Haar gaye, gussa aaya, aur seedha agla game. Phir ek aur. Raat ke do baj gaye.","और दसवीं ग़लती, जो बहुत रेटिंग खाती है। हार गए, ग़ुस्सा आया, और सीधा अगला गेम। फिर एक और। रात के दो बज गए।",'','e4 e5 Nf3 Nc6 Bc4 Nf6',(.1,.2,.32,.44,.56,.68),10)
l("Har haar ke baad, bas paanch minute ruko. Engine kholo, aur wo chaal dhoondho, jahan number sabse zyada hila.","हर हार के बाद, बस पाँच मिनट रुको। इंजन खोलो, और वो चाल ढूँढो, जहाँ नंबर सबसे ज़्यादा हिला।",B,'Ng5 h6',('engine','hila'),10,mark={'h6':'??'},badge=['h6','??','hila'],pts=[['5 minute ruko','paanch'],['Sabse badi galti dhoondho','dhoondho']])
l("Phir khud se poocho, maine ye kyun khela? Ek line mein likh lo. Das game ke baad, tumhe apni asli kamzori dikh jaayegi.","फिर ख़ुद से पूछो, मैंने ये क्यों खेला? एक लाइन में लिख लो। दस गेम के बाद, तुम्हें अपनी असली कमज़ोरी दिख जाएगी।",C+' h6',no=10,pts=[['5 minute ruko',0],['Sabse badi galti dhoondho',0],['Wajah ek line mein likho','line']],pause=.45)
# ---------- test ----------
QT='d4 d5 c4 dxc4 e3 b5 a4 c6 axb5 cxb5'; TE=dict(title='Chhota sa test')
l("Ab ek chhota sa test. Kaale ne c4 ka free pyaada khaya, aur ab usko bachane mein laga hai.","अब एक छोटा सा टेस्ट। काले ने c4 का फ्री प्यादा खाया, और अब उसको बचाने में लगा है।",'d4 d5 c4','dxc4 e3 b5 a4 c6 axb5 cxb5',(.04,.18,.31,.43,.55,.67,.79),hide=1,**TE)
l("Safed ki ek chaal, aur kaale ka bada nuksaan pakka. Paanch second. Socho.","सफ़ेद की एक चाल, और काले का बड़ा नुक़सान पक्का। पाँच सेकंड। सोचो।",QT,hide=1,timer=['second',5],pts=[['Safed ki chaal',0]],pause=5.0,**TE)
l("Rani f3 pe. Seedha kone ke haathi pe hamla. Aur kaala use theek se bacha nahi sakta. Kam se kam ek mohra toh gaya.","रानी f3 पे। सीधा कोने के हाथी पे हमला। और काला उसे ठीक से बचा नहीं सकता। कम से कम एक मोहरा तो गया।",QT,'Qf3',('f3',),mark={'Qf3':'!'},badge=['f3','!','hamla'],arrows=[['f3','a8','haathi',None,RD]],**TE)
l("Dekha? Yahan rani bahar nikli, par wajah ke saath. Rule todne ke liye, pehle rule pata hona chahiye.","देखा? यहाँ रानी बाहर निकली, पर वजह के साथ। रूल तोड़ने के लिए, पहले रूल पता होना चाहिए।",QT+' Qf3',pause=.4,**TE)
# ---------- recap ----------
RC=['Uski chaal dekho','Rani baad mein','Jaldi castling','Opening samjho','3 mohron se hamla','Aage ho? Badlo','Free? Pehle socho','Stalemate se bacho','Endgame seekho','Haar ka review']; RK=['uski','rani','castling','opening','teen','aage','free','stalemate','endgame','review']
l("Jaldi se sab ek saath. Uski chaal dekho. Rani baad mein. Jaldi castling. Opening samjho. Teen mohron se hamla.","जल्दी से सब एक साथ। उसकी चाल देखो। रानी बाद में। जल्दी कैसलिंग। ओपनिंग समझो। तीन मोहरों से हमला।",F,title='10 galtiyan, 10 rule',pts=[[s,w] for s,w in list(zip(RC,RK))[:5]])
l("Aage ho, toh mohre badlo. Free dikhe, toh pehle socho. Stalemate se bacho. Endgame seekho. Aur haar ka review karo.","आगे हो, तो मोहरे बदलो। फ्री दिखे, तो पहले सोचो। स्टेलमेट से बचो। एंडगेम सीखो। और हार का रिव्यू करो।",F,title='10 galtiyan, 10 rule',pts=[[s,0] for s in RC[:5]]+[[s,w] for s,w in list(zip(RC,RK))[5:]],pause=.4)
# ---------- end ----------
FT=dict(title='Roz ka plan',sub='')
l("Toh 1500 ka plan simple hai. Roz das puzzle. Roz ek lamba game, kam se kam das minute wala. Aur har haar ka review.","तो पंद्रह सौ का प्लान सिंपल है। रोज़ दस पज़ल। रोज़ एक लंबा गेम, कम से कम दस मिनट वाला। और हर हार का रिव्यू।",F,title='Roz ka plan',pts=[['10 puzzle','puzzle'],['1 lamba game (10+ min)','lamba'],['Har haar ka review','review']])
l("Ab comment mein likho, tumhari rating kitni hai, aur in das mein se tumhari sabse badi galti kaunsi hai.","अब कमेंट में लिखो, तुम्हारी रेटिंग कितनी है, और इन दस में से तुम्हारी सबसे बड़ी ग़लती कौनसी है।",F,title='Roz ka plan',pts=[['10 puzzle',0],['1 lamba game (10+ min)',0],['Har haar ka review',0]])
l("Ye video us dost ko bhej do, jo har baar bolta hai, bas ek aur game. Aur subscribe kar lo.","ये वीडियो उस दोस्त को भेज दो, जो हर बार बोलता है, बस एक और गेम। और सब्सक्राइब कर लो।",F,title='Roz ka plan',pts=[['10 puzzle',0],['1 lamba game (10+ min)',0],['Har haar ka review',0]],pause=2.5)
SW={"lagbhag har game mein dikhti hai":"bahut saare game mein dikhti hai","aur poora point gaya":"aur aadha point gaya","jo sabse zyada rating khaati":"jo bahut rating khaati"}
for x in L:
    for a,b in SW.items(): x['text']=x['text'].replace(a,b)
check(L,'rating'); print(len(L),'lines',sum(len(x['text'].split()) for x in L),'words',sum(len(x['tts']) for x in L),'chars')
