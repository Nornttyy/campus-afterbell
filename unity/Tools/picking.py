"""Offline triangle index for original click surfaces, including invisible hit meshes.
Static and moving copies of the same shape share one mesh and one hierarchy.
A returned distance uses world metres, even on a non-uniformly scaled prop.
"""
import struct
import numpy as np

class Selection:
    def __init__(self):
        self.instances=[]
        self.shapes={}
        self.indices=[]
        self.points=[]
        self.tree=[]
        self.point_count=0
        self.index_count=0
    def _shape(self,key,xyz,tri):
        if key in self.shapes:return self.shapes[key]
        # Remove UV and normal splits, keep exact positions.
        p,j=np.unique(np.asarray(xyz,'<f4'),axis=0,return_inverse=True)
        tri=j.reshape(-1)[tri].reshape(-1,3)
        self.points.append(p)
        pt=p[tri]
        low=pt.min(1)
        high=pt.max(1)
        centre=(low+high)*.5
        base=self.point_count
        self.point_count+=len(p)
        def split(ids):
            node=len(self.tree)
            self.tree.append(None)
            lo=low[ids].min(0)
            hi=high[ids].max(0)
            start=self.index_count
            n=len(ids)
            if n>24:
                mid=n//2
                dim=int(np.argmax(np.ptp(centre[ids],axis=0)))
                order=ids[np.argpartition(centre[ids,dim],mid)]
                split(order[:mid])
                split(order[mid:])
                n=0
            else:
                self.indices.append(tri[ids]+base)
                self.index_count+=n*3
            self.tree[node]=struct.pack('<6f3i',*lo,*hi,start,n*3,len(self.tree))
            return node
        result=split(np.arange(len(tri)))
        self.shapes[key]=result
        return result
    def add(self,node,xyz,tri,transform,wp,hit,mat):
        block=node.get('block',False)
        if not block and hit<0:return
        lo=wp.min(0); hi=wp.max(0)
        if hit<0 and (hi[1]<-.2 or lo[1]>9 or lo[0]>36 or hi[0]<-36 or lo[2]>48 or hi[2]<-48):return
        # Camera and ray coordinates have the Unity Z convention.
        lo[2],hi[2]=-hi[2],-lo[2]
        inv=np.linalg.inv(transform)
        inv[:,2]*=-1
        root=self._shape(node['geo'],xyz,tri)
        flags=int(block)|(2 if mat['double'] or node.get('pickOnly') else 0)|(4 if mat['back'] else 0)
        self.instances.append(struct.pack('<4i18f',node['rig']+1,root,hit,flags,*lo,*hi,*inv[:3].flat))
    def write(self):
        self.instances.sort(key=lambda b:struct.unpack_from('<i',b)[0])
        prefix=struct.pack('<4s4i',b'RAY1',self.point_count,self.index_count,len(self.tree),len(self.instances))
        return [prefix,np.concatenate(self.points).astype('<f4').tobytes(),np.concatenate(self.indices).astype('<i4').tobytes(),b''.join(self.tree),b''.join(self.instances)]

