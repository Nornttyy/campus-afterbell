"""Compile rigid items using their real display transforms in each setting.
One mesh per material per template is shared by the object pool, with no
animation palette lookup or managed work done per vertex during play.
"""
import json
from collections import defaultdict
from pathlib import Path
import numpy as np
from finishes import finish_params, factors
from animate import read, base, roles
from pack import out, q8, emit, maps, pack_images, aabb

def export():
    m,raw,mat=read('objects')
    info=json.loads((base/'anchors.json').read_text())
    info['models']=[]
    blocks=[];images=set()
    dtype=np.dtype([('pos','<3f4'),('nr','4i1'),('color','4u1'),('uv','<2f4'),('props','4u1')])
    assert dtype.itemsize==32
    for clip in m['clips']:
        key=clip['key']
        batches=defaultdict(list);boxes=[]
        for o in m['nodes']:
            assert o['slot']==0
            matrix=mat[clip['first'],o['bones'][0]['id']]
            axis=matrix[:,:3]
            det=np.linalg.det(axis)
            if abs(det)<1.e-16:continue
            vertices=np.frombuffer(raw,'<f4',count=o['n']*26,offset=o['buffer']).reshape(o['n'],26)
            for part in o['parts']:
                idx,tri=np.unique(np.frombuffer(raw,'<u4',count=part['n'],offset=part['offset']),return_inverse=True)
                v=vertices[idx]
                triangle=tri.reshape(-1,3)
                if (part['side']!=1)!=(det<0):triangle=triangle[:,[0,2,1]]
                arr=np.zeros(len(v),dtype)
                arr['pos']=(v[:,:3]@axis.T+matrix[:,3])*[1,1,-1]
                normal=v[:,3:6]@np.linalg.inv(axis)
                normal/=np.maximum(1.e-7,np.linalg.norm(normal,axis=1,keepdims=True))
                arr['nr'][:,:3]=np.rint(normal*[127,127,-127]*(-1 if part['side']==1 else 1))
                color=np.broadcast_to(np.array([*part['color'],part['alpha']],dtype='<f4'),(len(v),4)).copy()
                if part['vertex']:color*=v[:,6:10]
                color[:,:3]=np.sqrt(np.maximum(0,color[:,:3]))
                arr['color']=q8(color)
                tex=part['tex'];uv=v[:,10:12].copy()
                if tex:
                    images.add(tex)
                    if part.get('uv'):
                        tx=np.reshape(part['uv'],(3,3))
                        uv=uv@tx[:2,:2]+tx[2,:2]
                    if not part['flip']:uv[:,1]=1-uv[:,1]
                arr['uv']=uv
                rough,metal=factors(part)
                arr['props']=[0,round(255*rough),round(255*metal),255]
                wrap,detail=finish_params(part)
                if detail:images.add(detail)
                boxes.append(arr['pos'])
                flags=32|(2 if part['side']==2 else 0)|(1 if part['unlit'] else 0)|(4 if part['transparent'] and part['alpha']<.99 else 0)
                if metal>0:flags|=(53<<10)
                batches[Path(tex).stem,flags,part['cut'],wrap,detail].append((arr,triangle))
        if not boxes:
            raise ValueError('Missing '+key)
        model=dict(name=key,meshes=[],bounds=aabb(np.concatenate(boxes)))
        for (tex,flags,cut,wrap,detail),pieces in batches.items():
            indices=[];count=0
            for arr,t in pieces:
                blocks.append(arr.tobytes())
                indices.append(t+count);count+=len(arr)
            tri=np.concatenate(indices).astype('<u2' if count<65536 else '<u4')
            blocks.append(tri.tobytes())
            model['meshes'].append(dict(label=key,key=tex,wrap=wrap,detail=Path(detail).stem,flags=flags,cut=cut,em=[0,0,0],bounds=model['bounds'],count=count,indices=tri.size,poly=0))
        info['models'].append(model)
    dest=out/'items.camp'
    emit(dest,info,blocks,6)
    print(dest.name,len(info['models']),'models',len(info['poses']),'mounts',dest.stat().st_size,flush=True)
    # Use one atlas across the desk, the floor, the observer and both hand
    # roles. Textures with the same bytes are decoded only once.
    for name in roles+['studentView','teacherView']:
        actor=json.loads((base/(name+'.json')).read_bytes())
        images.update(detail for n in actor['nodes'] if not n['slot'] for part in n['parts']
                      for _,detail in (finish_params(part),) if detail)
        images.update(p['tex'] for n in actor['nodes']for p in n['parts'] if p['tex'])
    pack_images([maps/'images'/k for k in sorted(images)],out/'stock.tex')
if __name__=='__main__':export()
