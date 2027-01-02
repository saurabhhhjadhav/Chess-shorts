"""Every position legal, every number from Stockfish. Used by all long videos."""
import json, os, chess, chess.engine
def check(L, folder):
    C=f'{folder}/engine_cache.json'; cache=json.load(open(C)) if os.path.exists(C) else {}; en=None; H=[]; last=None; M={}
    def ev(b):
        nonlocal en
        if b.is_stalemate(): return dict(s='½-½',v=.5,pv='Stalemate',d=0)
        if b.is_checkmate(): return dict(s='1-0' if not b.turn else '0-1',v=0 if b.turn else 1,pv='Checkmate',d=0)
        k=b.fen()
        if k not in cache:
            en=en or chess.engine.SimpleEngine.popen_uci('/usr/games/stockfish'); r=en.analyse(b,chess.engine.Limit(time=4)); p=r['score'].white(); m=p.mate()
            s=(('M%d'%m) if m>0 else '-M%d'%-m) if m is not None else '%+.1f'%(p.score()/100); s='0.0' if s in('+0.0','-0.0') else s
            cache[k]=dict(s=s,v=(1 if m>0 else 0) if m is not None else p.wdl(model='lichess').expectation(),pv=b.variation_san(r['pv'][:4]),d=r['depth'],name=en.id['name'])
        return cache[k]
    for i,x in enumerate(L):
        s=x['scene']
        if s.get('joke'): continue
        if s.get('demo'):      # a piece alone on the board: moves must be possible, no engine number
            b=chess.Board(None); b.set_board_fen(s['fen'].split()[0]); H=[]; last=None; s['ev']=[]
            for u,_ in s['moves']: m=chess.Move.from_uci(u); b.turn=b.piece_at(m.from_square).color; assert m in b.pseudo_legal_moves,(i,u); b.push(m)
            continue
        b=chess.Board(s['fen']); assert b.is_valid(),(i,b.status())
        if s.get('cont'): assert b.fen()==last,(i,b.fen(),last)
        else: H=[]
        pre=s.get('from_start') or s.get('pre')
        if pre:
            H=[]; q=chess.Board(s['base']) if s.get('base') else chess.Board()
            for u in pre: m=chess.Move.from_uci(u); assert m in q.legal_moves; t=[q.fullmove_number,'w' if q.turn else 'b',q.san(m)]; q.push(m); t[2]+=M.get(q.fen(),''); H.append(t)
            assert q.fen()==b.fen()
        s['h0']=list(H); E=[ev(b)]; s['san']=[]; s['turn0']=b.turn
        for u,_ in s['moves']:
            m=chess.Move.from_uci(u); assert m in b.legal_moves,(i,u,b.fen()); t=[b.fullmove_number,'w' if b.turn else 'b',b.san(m)+s.get('mark',{}).get(u,'')]; s['san'].append(t); H.append(t); b.push(m); M[b.fen()]=s.get('mark',{}).get(u,''); E.append(ev(b))
        s['ev']=E; last=b.fen()
    json.dump(cache,open(C,'w'))
    if en: en.quit()
    json.dump(L,open(f'{folder}/lines.json','w'),ensure_ascii=False,indent=1)
    for i,x in enumerate(L):
        if x['scene'].get('joke') or x['scene'].get('demo'): continue
        print(i,[e['s'] for e in x['scene']['ev']],[t[2] for t in x['scene']['san']],x['scene']['ev'][-1]['pv'])
