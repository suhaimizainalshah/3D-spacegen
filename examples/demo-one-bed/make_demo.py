# A fictional one-bedroom flat for the demo and the studio's starting templates. Not a real home.
import json,os
P={"basis":"confirmed","src":["demo"],"conf":1}
def R(i,n,poly,floor,note,wall="#ece8de",fc=None,w=None):
    r={"id":i,"name":n,"poly":poly,"height":2.5,"floor":floor,"wallColour":wall,"note":note,"prov":P}
    if fc:r["floorColour"]=fc
    if w:r["wall"]=w
    return r
def O(i,t,n,room,pos,size,layer,rot=0,elev=0,col=None,**kw):
    o={"id":i,"type":t,"name":n,"room":room,"pos":pos,"size":size,"layer":layer,"prov":P}
    if rot:o["rot"]=rot
    if elev:o["elev"]=elev
    if col:o["colour"]=col
    o.update(kw);return o
def D(i,t,a,b,head=2.03,sill=0,swing=None):
    d={"id":i,"type":t,"a":a,"b":b,"sill":sill,"head":head,"prov":P}
    if swing:d["swing"]=swing
    return d
s={"spacegen":"1.0","meta":{"name":"Demo flat","subtitle":"A fictional one-bedroom flat","height":2.5,
 "scale":{"basis":"confirmed","plusMinus":0.05,"note":"Drawn to these sizes for the demo; it is not a real home."}},
 "sources":[{"id":"demo","kind":"model","note":"Fictional flat drawn for the Spacegen demo"}],
 "rooms":[R("living","Living room and kitchen",[[0,0],[4.6,0],[4.6,4.8],[0,4.8]],"wood","Open plan, with the kitchen along the back wall.",fc="#b38b5d"),
  R("bedroom","Bedroom",[[4.7,0],[7.9,0],[7.9,3.4],[4.7,3.4]],"carpet","Quiet side, away from the street.",wall="#e7ece6",fc="#a59a88"),
  R("hall","Hall",[[4.7,3.5],[7.9,3.5],[7.9,4.8],[4.7,4.8]],"wood","",fc="#b38b5d"),
  R("bathroom","Bathroom",[[4.7,4.9],[6.6,4.9],[6.6,7.1],[4.7,7.1]],"tile","",wall="#dfe3e0",fc="#d9d6cf",w="tile")],
 "openings":[D("win-living","window",[1.0,0],[3.6,0],head=2.2,sill=.85),D("win-bed","window",[5.4,0],[7.2,0],head=2.2,sill=.85),
  D("door-bed","door",[5.0,3.45],[5.8,3.45],swing="left"),D("arch-living","opening",[4.65,3.7],[4.65,4.6]),
  D("door-bath","door",[5.0,4.85],[5.75,4.85],swing="right"),D("front-door","front-door",[6.8,4.8],[7.7,4.8],swing="left")],
 "objects":[O("sofa","sofa","Sofa","living",[.47,3.0],[2.0,.85,.9],"furniture",rot=90,col="#5f6b73"),
  O("coffee","table","Coffee table","living",[1.45,3.0],[1.0,.42,.55],"furniture",rot=90,col="#b98a52"),
  O("rug","rug","Rug","living",[1.6,3.0],[1.6,.01,2.3],"furniture",rot=90,col="#c9b9a0",colour2="#8c6e55"),
  O("tv","tv","Television","living",[4.57,3.0],[.9,.52,.05],"fixture",rot=-90,elev=1.15),
  O("armchair","armchair","Armchair","living",[1.0,.95],[.8,.8,.8],"furniture",rot=150,col="#8d9a7c"),
  O("dining","table","Dining table","living",[3.3,1.6],[.9,.75,.9],"furniture",col="#c9a46a"),
  O("chair-1","chair","Dining chair","living",[3.3,1.0],[.45,.85,.45],"furniture",col="#c9a46a"),
  O("chair-2","chair","Dining chair","living",[3.3,2.2],[.45,.85,.45],"furniture",rot=180,col="#c9a46a"),
  O("kitchen","kitchen","Kitchen","living",[1.45,4.5],[2.4,.9,.6],"fixture",rot=180,col="#e8e4da",colour2="#a7794a"),
  O("plant","box","Plant","living",[4.2,.35],[.4,.9,.4],"belongings",col="#5f7f4f"),
  O("curtain-l","curtain","Curtain","living",[.75,.06],[.5,2.3,.08],"furniture",col="#d8d2c4"),
  O("curtain-r","curtain","Curtain","living",[3.85,.06],[.5,2.3,.08],"furniture",col="#d8d2c4"),
  O("bed","bed","Double bed","bedroom",[6.88,1.7],[1.4,.45,2.0],"furniture",rot=-90,col="#7a5a3c",colour2="#b7c4b0"),
  O("wardrobe","wardrobe","Wardrobe","bedroom",[7.0,3.1],[1.2,2.1,.6],"furniture",rot=180,col="#f1efe9"),
  O("drawers","drawers","Chest of drawers","bedroom",[4.93,1.2],[.8,.8,.45],"furniture",rot=90,col="#c9a46a"),
  O("picture","frame","Picture","bedroom",[7.88,1.7],[.7,.5,.02],"belongings",rot=-90,elev=1.35,col="#b8c2cf"),
  O("coats","clothes","Coats","hall",[7.82,4.05],[.9,1.25,.34],"belongings",rot=-90,elev=.55,col="#4d5a6b"),
  O("shoes","rack","Shoe rack","hall",[6.2,4.62],[.6,.5,.3],"belongings",rot=180,col="#e8e4da"),
  O("bath","bath","Bath","bathroom",[5.65,6.74],[1.7,.55,.72],"fixture",rot=180),
  O("wc","wc","Toilet","bathroom",[6.29,5.65],[.38,.8,.6],"fixture",rot=-90),
  O("basin","basin","Basin","bathroom",[4.92,5.85],[.5,.85,.4],"fixture",rot=90),
  O("towel","towelrail","Towel rail","bathroom",[6.57,6.2],[.45,.9,.05],"fixture",rot=-90,elev=.3)]}
json.dump(s,open(os.path.join(os.path.dirname(__file__),'scene.json'),'w'),indent=1)
