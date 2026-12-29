# Açık kaynak lisans kontrolü

Kontrol tarihi: 25 Aralık 2026. Uygulamanın içine giren üçüncü taraf kodlar:

| Kütüphane | Sürüm | Lisans | Ticari satış |
| --- | --- | --- | --- |
| three.js (3D görünüm, yalnız kullanılan bölümler) | 0.188.0 | MIT | Uygun |
| Capacitor (core, android, app, filesystem, share) | 7.x | MIT | Uygun |
| AndroidX kütüphaneleri (appcompat, core, webkit, splashscreen…) | Capacitor'ın istediği sürümler | Apache 2.0 | Uygun |

MIT ve Apache 2.0, kapalı kaynaklı ve ücretli ürünlerde kullanıma izin verir. Şart: telif ve lisans metninin ürünle birlikte verilmesi. Uygulamanın **Hakkında** sayfasında three.js ve Capacitor için telif satırı ve MIT metni vardır.

Yapılması iyi olur: mağazaya çıkmadan önce Hakkında sayfasına AndroidX için Apache 2.0 bildirimi de eklemek (Apache 2.0 lisans metninin ya da bağlantısının verilmesini ister).

Görsel, video ve PDF çıktıları için ek kütüphane yoktur; tarayıcı motorunun kendi özellikleri kullanılır. Yazı tipi olarak cihazın sistem yazı tipi kullanılır, uygulamaya yazı tipi gömülmemiştir. Simgeler ve logo bu proje için çizilmiştir.

Bu bir hukuki görüş değildir; satıştan önce bir hukukçuya göstermek iyi olur.

## three.js dosyasını yeniden üretmek

`www/js/three.js` elle değiştirilmez; `window.bttThree` verir. Boş bir klasörde `npm i three@0.188.0 esbuild`, aşağıdaki satırları `giris.js` olarak kaydet, sonra komutu çalıştır.

```js
export { WebGLRenderer, Scene, PerspectiveCamera, Group, Mesh, InstancedMesh, LineSegments, Sprite, Fog, Color, Matrix4, Quaternion, Vector3, SRGBColorSpace, BufferGeometry, Float32BufferAttribute, CapsuleGeometry, CylinderGeometry, ConeGeometry, SphereGeometry, IcosahedronGeometry, CircleGeometry, PlaneGeometry, BoxGeometry, LatheGeometry, Vector2, DoubleSide, MeshLambertMaterial, MeshBasicMaterial, LineBasicMaterial, SpriteMaterial, ShadowMaterial, HemisphereLight, DirectionalLight, CanvasTexture, PCFShadowMap, DataTexture, MeshDepthMaterial } from 'three';
export { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
```

```
npx esbuild giris.js --bundle --minify --format=iife --global-name=bttThree --target=es2019 --legal-comments=inline --outfile=three.js
```
