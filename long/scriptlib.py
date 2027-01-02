"""Small helpers for a board-only script: l(text, tts, moves already played, moves to show, when to show them)."""
import chess; from checklib import check
L=[]; R,Y,G='rgba(232,64,44,.72)','#dbc34c','rgba(88,190,110,.72)'; RD,GR='#f8553f','#58be6e'; TT={}; CFG={'head':''}
def l(text,tts,pre='',mv='',at=(),no=None,pause=0,mark=None,**k):
    b=chess.Board(); base=b.fen(); P=[b.push_san(s).uci() for s in pre.split()]; f=b.fen(); c=b.copy(); M=[c.push_san(s).uci() for s in mv.split()]; assert len(M)==len(at),(text,M)
    sc=dict(type='board',fen=f,base=base,pre=P,moves=[[m,a] for m,a in zip(M,at)],mark={M[mv.split().index(a)]:s for a,s in (mark or {}).items()},**k)
    if no: sc.update(no=no,title=TT[no])
    else: sc.setdefault('title',CFG['head'])
    L.append(dict(who='N',text=text,tts=tts,pause=pause,scene=sc))
ar=lambda a,b,w,u=None,c=RD:[a,b,w,u,c]; on=lambda *p:[[s,0] for s in p]; hls=lambda sq,c,a,b=None:[[s,c,a]+([b] if b else []) for s in sq.split()]
def done(folder,unit):
    L[0]['scene']['unit']=unit; check(L,folder); print(len(L),'lines',sum(len(x['text'].split()) for x in L),'words',sum(len(x['tts']) for x in L),'chars')
def after(moves): b=chess.Board(); [b.push_san(s) for s in moves.split()]; return b
