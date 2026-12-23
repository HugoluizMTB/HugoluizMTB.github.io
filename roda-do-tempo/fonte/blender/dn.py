import ctypes as C,numpy as np,glob,OpenEXR
_l=C.CDLL(glob.glob('/usr/local/lib/python3*/dist-packages/bpy/lib/libOpenImageDenoise.so.2')[0])
for n in ('oidnNewDevice','oidnNewFilter'): getattr(_l,n).restype=C.c_void_p
_l.oidnNewDevice.argtypes=[C.c_int]; _l.oidnCommitDevice.argtypes=[C.c_void_p]; _l.oidnNewFilter.argtypes=[C.c_void_p,C.c_char_p]
_l.oidnSetSharedFilterImage.argtypes=[C.c_void_p,C.c_char_p,C.c_void_p,C.c_int]+[C.c_size_t]*5
_l.oidnSetFilterBool.argtypes=[C.c_void_p,C.c_char_p,C.c_bool]; _l.oidnCommitFilter.argtypes=[C.c_void_p]; _l.oidnExecuteFilter.argtypes=[C.c_void_p]; _l.oidnReleaseFilter.argtypes=[C.c_void_p]
_l.oidnGetDeviceError.argtypes=[C.c_void_p,C.POINTER(C.c_char_p)]; _l.oidnGetDeviceError.restype=C.c_int
dev=_l.oidnNewDevice(0); _l.oidnCommitDevice(dev)
def run(name,img,alb=None,nrm=None,hdr=False,clean=False,main='color'):
    h,w=img.shape[:2]; out=np.empty_like(img); f=_l.oidnNewFilter(dev,b'RT')
    def s(k,a): _l.oidnSetSharedFilterImage(f,k,a.ctypes.data,3,w,h,0,0,0)
    s(main.encode(),img)
    if alb is not None: s(b'albedo',alb)
    if nrm is not None: s(b'normal',nrm)
    s(b'output',out)
    if hdr: _l.oidnSetFilterBool(f,b'hdr',True)
    if clean: _l.oidnSetFilterBool(f,b'cleanAux',True)
    _l.oidnCommitFilter(f); _l.oidnExecuteFilter(f); e=C.c_char_p(); 
    if _l.oidnGetDeviceError(dev,C.byref(e)): print('OIDN',e.value)
    _l.oidnReleaseFilter(f); return out
def load(p):
    f=OpenEXR.File(p,separate_channels=True); ch={k:v for q in f.parts for k,v in q.channels.items()}
    def g(n,c='RGB'): return np.ascontiguousarray(np.stack([ch[f'ViewLayer.{n}.{x}'].pixels.astype(np.float32) for x in c],-1))
    groups=[k.split('.')[1][9:] for k in ch if k.startswith('ViewLayer.Combined_') and k.endswith('.R')]
    return ch,g,groups
def layers(p,only=None):
    ch,g,gr=load(p); al=run('a',g('Denoising Albedo'),main='albedo'); nr=run('n',g('Denoising Normal','XYZ'),main='normal')
    return {k:run(k,g('Combined_'+k),al,nr,True,True) for k in gr if only is None or k in only},ch,g
