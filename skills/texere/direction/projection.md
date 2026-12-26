# Projection and contact

Choose flat graphics, an orthographic scene or perspective. Keep edges, proportions and layer order consistent. For opening surfaces, thickness, backs or parallax, put connected parts in one space with a shared camera. Use Blender, WebGL, CSS 3D or projected vertices.

1. Define dimensions, shared edges and pivots locally. Rotate components on their own axes before parent pose and camera. Avoid independent scaling, shear or translation of connected planes.
2. Bind type, materials and highlights to surfaces. Project texture corners with geometry. Canvas affine transforms cannot represent arbitrary perspective quads. Use perspective-correct texturing or 3D. Match cast and contact shadows to light and contact. Check openings, sides and bottoms.
3. Remove texture and depth of field. Inspect wireframes at start, widest angle, midpoint and end. Check hinges, thickness, parallel lines and back faces. Restore texture and check for drifting text. Favor credible flat framing when sufficient.

## Paths and occlusion

Extend the unmasked path. Draw the subject envelope, supporting surface and occluding boundary. Determine depth order from the viewer's position, including flat graphics.

| Relationship | Required evidence during partial overlap |
| --- | --- |
| Through an opening | The route intersects the opening with adequate clearance. The far edge sits behind the subject. The near edge masks it by depth. Where the interior is visible, part of the subject appears inside and support continues |
| Behind foreground | Occlusion follows the contour. Track the same feature through disappearance and reappearance in relative motion order |
| Graphic wipe | Verify direction, edge and reveal timing. No physical aperture is required |

A frontal opening leads into depth. For lateral travel, turn the path, choose an oblique view or use a side cutaway exposing the passage. Never paste a whole frontal frame over lateral action. Where the interior cannot be seen, establish depth with side walls, contact or shadow. Avoid unrelated empty holes.

Inspect consecutive frames before contact, during overlap and after occlusion in rough and final cuts. Verify exit independently, including the first feature to emerge and direction. Step through both boundaries, then play at speed. Repair camera, path or layers for disappearance at the outer edge, penetration of solids, broken support or premature clipping. A clean fully covered seam proves neither boundary.

## Projection helper

Import scripts/projection.mjs in Node or browser. Camera faces positive Z, X right and Y down. rotateAround moves 3D points. project returns pixels. planeMatrix takes top left, top right and bottom left. The DOM plane starts at canvas origin, measures 600 by 400 pixels and has no parent perspective.

```js
import {rotateAround,planeMatrix} from './scripts/projection.mjs'
const camera={cx:960,cy:540,f:1400}
const edge=[[-300,200,1500],[300,200,1500]]
const corners=[[-300,-200,1500],[300,-200,1500],edge[0]]
function pose(element,angle){
  const points=corners.map(p=>rotateAround(p,edge,angle))
  element.style.transformOrigin='0 0'
  element.style.transform='matrix3d('+planeMatrix(points,600,400,camera).join(',')+')'
}
```

For moving seams derive both endpoints independently from each final transform, in the same order. Record at least start, middle and end in shot joints, e.g. `{"at":0.4,"base":[[680,727],[1240,727]],"moving":[[680,727],[1240,727]]}`. Investigate error over one delivery pixel. Never copy one array into both. Measure the same physical axis despite thickness. Omit joints without a shared seam.
