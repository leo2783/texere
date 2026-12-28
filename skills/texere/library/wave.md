# Wave 聲波轉場

適合把橫向訊號收成放射狀圖形。先選定畫面中能接續的輪廓和音樂落點。若目標是長方形，請改選能保留該輪廓的轉場。

```js
import {wave} from './wave.mjs'
function draw(ctx, frame, fps, start, bpm) {
  const seconds = (frame - start) / fps
  const beat = seconds * bpm / 60
  if (beat < 0 || beat >= 5) return
  wave(ctx, (beat - 1) / 3, {
    width: 1280, height: 720, seconds, radius: 185,
    petals: 12, phase: 0, color: '#e3ff5f', accent: '#ffaed4'
  })
}
```

呼叫端每幀先清背景。第一拍保留行波，中間三拍彎成環，末拍讓觀眾辨識輪廓，再切到相同中心、角度和半徑的圖形。依音樂樂句調整拍數。seconds 控制波的行進，phase 是終點旋轉弧度。參數不會自動偵測聲音。用 waveBars 取得每根線條的中心、角度、寬和高。半幀檢查可傳入 frame + 0.5。

## 平面接觸與鏡頭

以 orbit 建立指向原點的鏡頭。把圖案畫進正方形離屏 Canvas 後，以 texturePlane(source, layer) 建立繪製函式，再呼叫 drawPlane(ctx, project, halfSize, angle)。兩函式分別從 camera.mjs 和 plane.mjs 匯入。layer 為正方形，邊長要能容納整個投影。來源有變動時重建繪製函式。這個 CPU 範例適合離線輸出。

標籤、邊緣與接觸物共用 project。盤面設為 Z=0，厚度沿正 Z 延伸。以 planeUV 將投影點反算回材質座標，在半幀驗證軸心不漂移、近側比遠側大、接觸點落在預期半徑。
