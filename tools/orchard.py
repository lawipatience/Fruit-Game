"""Generate the Apple Hunt toy orchard sprites. Run from repo root with Blender 4.3:
blender -b -t 4 -P tools/orchard.py
"""
import bpy as b, math as m, mathutils as mu, os, random
from math import pi, sin, cos, radians as rad
from mathutils import Vector
random.seed(3)
b.ops.wm.read_factory_settings(use_empty=True)
scene = b.context.scene
scene.render.engine='CYCLES'
scene.cycles.samples=int(os.getenv('SAMPLES','14'))
scene.cycles.use_denoising=False
scene.cycles.max_bounces=3
scene.render.film_transparent=True
scene.view_settings.view_transform='Khronos PBR Neutral'
scene.world=b.data.worlds.new("Soft daylight")
scene.world.use_nodes=True
scene.world.node_tree.nodes['Background'].inputs[0].default_value=(.74,.81,1,1)
scene.world.node_tree.nodes['Background'].inputs[1].default_value=1.05
def sun(direction,strength,tint,size):
    b.ops.object.light_add(type='SUN')
    s=b.context.object
    s.rotation_euler=Vector(direction).to_track_quat('Z','Y').to_euler()
    s.data.energy=strength
    s.data.angle=rad(size)
    s.data.color=tint
sun((-4,-5,9),4,(1,.86,.63),15)
sun((3,5,5),3,(1,.92,.6),23)

materials={}
def mat(col):
    if col not in materials:
        a=b.data.materials.new(col)
        a.use_nodes=True
        surf=a.node_tree.nodes['Principled BSDF']
        surf.inputs[0].default_value=tuple((n/255)**2.2 for n in bytes.fromhex(col))+(1,)
        surf.inputs['Roughness'].default_value=.23 if col in [black,red] else .54
        materials[col]=a
    return materials[col]
black='201827'
white='fff8e8'
cream='ffdf92'
red='e71b2a'
green='65b529'
leaf='31993e'
blue='146ab9'
wood='914429'
dark='512632'
gold='ffae12'
straw='f4af45'
skin='9f4e2c'
hair='341c26'
items=[]
def add(col,rot):
    o=b.context.object
    o.rotation_euler=tuple(rad(v) for v in rot)
    o.data.materials.append(mat(col))
    for p in o.data.polygons: p.use_smooth=True
    items.append(o)
    return o
def ell(pos,size,col,rot=(0,0,0)):
    b.ops.mesh.primitive_uv_sphere_add(segments=24,ring_count=16,location=pos)
    o=add(col,rot)
    o.scale=size if type(size)==tuple else (size,)*3
    return o
def box(pos,size,col,bev=.05,rot=(0,0,0)):
    b.ops.mesh.primitive_cube_add(size=1,location=pos)
    o=add(col,rot)
    for v in o.data.vertices: v.co=Vector([v.co[i]*size[i] for i in range(3)])
    if bev:
        a=o.modifiers.new("Soft corners",'BEVEL')
        a.width=bev
        a.segments=3
        o.modifiers.new("Normals",'WEIGHTED_NORMAL')
    return o
def stick(start,end,r,col,r2=None):
    v=Vector(end)-Vector(start)
    b.ops.mesh.primitive_cone_add(vertices=20,radius1=r,radius2=r if r2 is None else r2,depth=v.length,location=Vector(start)+v*.5)
    o=add(col,(0,0,0))
    o.rotation_euler=v.to_track_quat('Z','Y').to_euler()
    return o
def ring(pos,r,t,col,rot=(0,0,0)):
    b.ops.mesh.primitive_torus_add(major_segments=36,minor_segments=10,location=pos,major_radius=r,minor_radius=t)
    return add(col,rot)
def sprout(x,y,z,s=1):
    ell((x+s*.25,y,z+s*.12),(.34*s,.075*s,.152*s),green,(12,-32,0))
    ell((x-s*.2,y,z+s*.08),(.24*s,.08*s,.12*s),leaf,(-15,25,0))
def apple(col=red):
    for i in (-1,1):
        ell((i*.21,0,.61),(.49,.56,.6),col,(0,i*12,0))
    ell((0,0,.59),(.58,.59,.57),col)
    stick((0,0,1.02),(-.13,0,1.53),.052,wood,.066)
    ell((.19,0,1.4),(.35,.12,.164),green,(0,-30,0))
def eyes(x,y,z,r):
    for i in (-1,1):
        ell((x*i,y,z),(r,r*.68,r*1.35),black)
        ell((x*i-.025,y-r*.63,z+.04),r*.255,white)
def farmer(step=0):
    # Arms, legs and basket
    for i in (-1,1):
        ell((i*.21,-i*step*.157,.42),(.21,.25,.29),blue)
        ell((i*.22,-.06-i*step*.345,.19+max(i*step,0)*.133),(.226,.31,.19),wood)
        ell((i*.22,-.06-i*step*.345,.095+max(i*step,0)*.133),(.23,.32,.09),dark)
        ell((i*.46,i*step*.117,.99),(.173,.18,.28),'ffae16',(0,-i*32,0))
        ell((i*.58,-.058+i*step*.26,.79+abs(step)*.075),(.153,.153,.185),skin)
    ell((0,0,.87),(.46,.364,.53),'ffc51b')
    ell((0,0,.7),(.48,.389,.35),blue)
    box((0,-.31,.89),(.54,.165,.42),blue,.08)
    for i in (-1,1):
        box((i*.255,-.29,1.12),(.123,.12,.41),blue,.045,(0,i*13,0))
        ell((i*.23,-.378,1.02),.055,cream)
    box((0,-.393,.84),(.25,.04,.15),'3297ee')
    ring((0,0,1.28),.35,.105,red)
    # Puffs, face and hair
    ell((0,.065,1.94),(.794,.64,.754),hair)
    for i in (-1,1):
        ell((i*.72,.23,1.61),(.351,.33,.376),hair)
        for j in range(6):
            ell((i*.72+.222*cos(j),.19,1.63+.222*sin(j)),.177,hair)
        ell((i*.686,-.041,1.79),.152,skin)
        ell((i*.713,-.113,1.675),.066,gold)
    ell((0,-.114,1.9),(.705,.61,.627),'b86439')
    eyes(.272,-.668,1.903,.084)
    ell((0,-.721,1.799),(.089,.068,.063),'933924')
    for i in (-1,1):
        ell((i*.405,-.604,1.76),(.116,.035,.062),'d25937',(0,0,i*32))
        ell((i*.27,-.637,2.079),(.108,.04,.03),hair,(0,i*8,0))
    for j in range(-6,7):
        ell((j*.022,-.666,1.61+.0017*j*j),.019,hair)
    for j in range(6):
        ell((-.56+.22*j,-.5,2.343+.08*sin(j)),(.2,.16,.21),hair)
    # Straw hat and daisy
    ell((0,.03,2.395),(1.134,.946,.116),straw,(-10,-4,0))
    ell((0,.018,2.555),(.74,.7,.53),'ffc962')
    ring((0,.045,2.542),.708,.098,red,(-9,-4,0))
    for j in range(7):
        ell((-.566+.152*cos(j*.897),-.613,2.679+.152*sin(j*.897)),.091,white)
    ell((-.566,-.68,2.679),.125,gold)
    basket=len(items)
    stick((.64,-.27,.421),(.64,-.27,.763),.22,'c46b27',.308)
    for z in range(3):ring((.64,-.27,.46+z*.14),.24+z*.04,.035,straw)
    ring((.64,-.27,.723),.285,.029,wood,(90,0,0))
    ell((.73,-.35,.811),.152,red)
    sprout(.73,-.35,.968,.2)
    for o in items[basket:]:
        o.location.y+=step*.26
        o.location.z+=abs(step)*.075
def pip(step=0):
    gray='62657e'
    # striped tail
    for j in range(7):
        ell((-.39-j*.13,.22,.37+j**1.5*(.073+step*.017)),.275 if j<6 else .245,[gray,'313048'][j%2])
    ell((0,0,.63),(.6,.5,.583),gray)
    ell((0,-.331,.625),(.387,.192,.41),white)
    for i in (-1,1):
        ell((i*.3,-.12-i*step*.245,.16+max(i*step,0)*.115),(.225,.281,.166),black)
        ell((i*.489,-.292+i*step*.135,.642),(.152,.182,.245),black,(0,-i*34,0))
        ell((i*.546,0,1.931),(.273,.18,.411),black,(0,i*28,0))
        ell((i*.562,-.085,1.926),(.196,.127,.295),'e28781',(0,i*28,0))
    ring((0,0,1.053),.523,.13,red)
    ell((-.626,.014,.909),(.378,.124,.15),red,(0,-33,0))
    ell((0,0,1.575),(.857,.673,.678),gray)
    ell((0,-.24,1.39),(.88,.511,.397),white)
    for i in (-1,1):
        ell((i*.371,-.554,1.55),(.416,.185,.236),'272336',(0,i*23,0))
        ell((i*.32,-.697,1.56),(.119,.056,.125),cream)
    eyes(.317,-.735,1.566,.081)
    ell((0,-.706,1.391),(.276,.164,.185),white)
    ell((0,-.854,1.467),(.132,.088,.086),black)
def tree(autumn=False):
    stick((0,0,0),(0,0,2),.24,wood,.135)
    for i in (-1,1):
        stick((0,0,.56),(i*.63,0,1.32),.125,wood,.088)
    colors=['d25616','f38b16','ffa522','ffbc22'] if autumn else ['228038','409d29','75b528','92c729']
    for j in range(7):
        a=j*2.4
        ell((.622*cos(a),.56*sin(a),1.47+.11*j),(.744,.732,.773),colors[j//3])
    ell((0,0,2.41),(.948,.927,.906),colors[-1])
    for x,y,z in [(-.65,-1.19,1.917),(.517,-1.161,1.642),(.06,-.921,2.689),(.97,-.702,2.289),(-1,-.711,1.387)]:
        ell((x,y,z),.189,red)
        sprout(x,y,z+.18,.29)
def shrub():
    for j in range(7):
        ell((.41*cos(j),.34*sin(j),.328+j*.036),.436,[leaf,'56aa23',green][j//3])
    for j in range(5):
        ell((.56*cos(j),.66*sin(j),.63),.088,['ff678b',white][j%2])
def house(style):
    roof=[red,'158da9','904592'][style]
    wall=['ffe9b2','f0ba6e','ffc98d'][style]
    box((0,0,.95),(3,1.96,1.898),wall,.09)
    box((0,0,.174),(3.12,2.062,.32),'a35635',.05)
    box((.96,.275,2.39),(.432,.46,1.244),wood)
    box((.96,.275,3),(.55,.552,.25),'bc6436')
    for i in (-1,1):
        box((i*1.406,-.98,.965),(.139,.14,1.86),wood)
        for j in range(9):
            box((-.0+(j-4)*.4,i*.622,2.257),(.457,1.797,.266),roof,.09,(-i*36,0,0))
        box((i*.93,-1,1.09),(.634,.167,.701),wood)
        box((i*.93,-1.094,1.09),(.47,.071,.555),cream)
        box((i*.93,-1.148,1.09),(.048,.07,.556),wood)
        box((i*.93,-1.148,1.09),(.551,.07,.049),wood)
        box((i*.93,-1.163,.725),(.747,.271,.19),'b95830')
        for j in range(5):
            x=i*.93+(j-2)*.14
            ell((x,-1.259,.844),.104,leaf)
            ell((x,-1.259,.948+.04*sin(j)),.081,[red,cream][j%2])
    box((0,-1.033,.69),(.856,.203,1.37),wood,.098)
    box((0,-1.141,.667),(.685,.067,1.23),'248e97' if style==0 else 'b53723')
    ell((.212,-1.187,.593),.068,gold)
    ring((0,-1.184,1),.143,.041,cream,(90,0,0))
    box((0,-1.274,.054),(1.108,.55,.142),straw)
    for i in (-1,1):
        box((i*.37,-1.287,1.683),(.997,.764,.177),roof,.047,(0,i*33,0))
    if style==1:
        stick((0,0,2.418),(0,0,3.6),.688,cream,.474)
        stick((0,0,3.553),(0,0,4.066),.672,roof,.03)
        stick((0,0,3.296),(0,-.95,3.296),.134,wood)
def blades():
    for i in range(4):
        a=.42+i*pi/2
        box((.632*sin(a),0,.632*cos(a)),(.11,.169,1.38),wood,.043,(0,m.degrees(a),0))
        box((.935*sin(a),-.052,.935*cos(a)),(.323,.091,.87),white,.031,(0,m.degrees(a),0))
    ell((0,-.133,0),.19,gold)
def bee():
    for i in (-1,1):
        ell((i*.51,.036,.465),(.441,.124,.301),'eaffff',(0,-i*28,0))
        stick((i*.147,0,.286),(i*.214,0,.646),.022,black)
        ell((i*.214,0,.646),.052,black)
    ell((0,0,0),(.56,.46,.492),black)
    ell((0,-.207,.02),(.488,.364,.46),gold)
    eyes(.19,-.529,.062,.05)
    ell((0,.257,.022),(.431,.378,.406),gold)
def fence():
    for z in (.28,.59):box((0,0,z),(2,.116,.17),'b36035')
    for i in range(5):
        x=(i-2)*.4
        box((x,-.136,.478),(.301,.145,.934),straw,.069)
        ell((x,-.21,.614),.035,wood)
def pumpkin():
    for i in range(8):
        ell((.31*cos(i*pi/4),.31*sin(i*pi/4),.39),(.273,.273,.398),'fa7109')
    stick((0,0,.553),(.104,0,.938),.086,leaf)
    sprout(.08,0,.827,.6)
def flowers():
    for j in range(4):
        x=.325*cos(j*pi/2)
        y=.33*sin(j*pi/2)
        z=.312+.1*j
        stick((x,y,0),(x,y,z),.033,leaf)
        sprout(x,y,.162,.553)
        for i in range(6):
            ell((x+.161*cos(i*pi/3),y+.117*sin(i*pi/3),z+.123*sin(i*pi/3)),.107,[white,'ff81bc'][j%2])
        ell((x,y-.067,z+.057),.116,gold)
# Fit each object to a fixed ortho tile. The alpha bounds are trimmed on export.
angle=rad(30)
up=Vector((0,sin(angle),cos(angle)))
b.ops.object.camera_add(location=(0,-40*cos(angle),40*sin(angle)),rotation=(pi/2-angle,0,0))
scene.camera=b.context.object
scene.camera.data.type='ORTHO'
scene.camera.data.ortho_scale=20
poses=[
    (farmer,-17,13),(pip,-14,14),(apple,-10,12),(lambda:apple(gold),-10,12),
    (tree,0,0),(lambda:tree(True),0,-23),(shrub,0,0),(flowers,0,0),
    (lambda:house(0),0,9),(lambda:house(1),0,0),(lambda:house(2),0,-9),(blades,-30,0),
    (bee,-15,14),(pumpkin,0,0),(fence,0,0),(lambda:apple('83ce21'),0,-24)
 ]
if os.getenv('WALK'):
    poses=[(lambda:farmer(1),-17,33),(lambda:farmer(-1),-17,33),
           (lambda:pip(1),-14,33),(lambda:pip(-1),-14,33)]
    scene.render.use_border=True
    scene.render.use_crop_to_border=True
    scene.render.border_min_y=.75
for n,(make,tilt,yaw) in enumerate(poses):
    items.clear()
    make()
    transform=mu.Euler((rad(tilt),0,rad(yaw))).to_matrix().to_4x4()
    b.context.view_layer.update()
    pts=[transform@o.matrix_world@v.co for o in items for v in o.data.vertices]
    X=[p.x for p in pts]
    Y=[up.dot(p) for p in pts]
    k=4.78/max(max(X)-min(X),max(Y)-min(Y))
    pos=Vector(((n%4-1.5)*5,0,0))+up*((1.5-n//4)*5)
    offset=pos-Vector(((max(X)+min(X))/2,0,0))*k-up*((max(Y)+min(Y))*k*.5)
    for o in items:
        o.matrix_world=mu.Matrix.Translation(offset)@mu.Matrix.Scale(k,4)@transform@o.matrix_world
scene.render.resolution_x=scene.render.resolution_y=int(os.getenv('SIZE','1792'))
scene.render.filepath='/tmp/walk.png' if os.getenv('WALK') else '/tmp/toys.png'
b.ops.render.render(write_still=True)
