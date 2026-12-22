# Gaussian Splattingを学ぶ

note連載「Gaussian Splattingを学ぶ」のサンプルコードと、ブラウザで動かせる実験。

- [Web教科書（第4・5章）](https://satoooh.github.io/gaussian-splatting-guide/textbook/) ／ [一粒の59個の数と座標系](https://satoooh.github.io/gaussian-splatting-guide/rosetta/)
- 動かせる実験：https://satoooh.github.io/gaussian-splatting-guide/
- サンプルコード：[code/](code/)

## 動かせる実験

- 第1章　[実写のスプラットを回す](https://satoooh.github.io/gaussian-splatting-guide/lab/real3d/)　観葉植物は113,648粒、[料理](https://satoooh.github.io/gaussian-splatting-guide/lab/real3d/?題材=bowl)はBrushで学習した159,074粒。視点を動かして、葉や皿の縁を見てみよう。
- 第2章　[形を作る](https://satoooh.github.io/gaussian-splatting-guide/lab/covariance/)　回しても変わらない値と、変わる値を見分ける。
- 第2章　[方向で変わる色](https://satoooh.github.io/gaussian-splatting-guide/lab/sh/)　次数を下げると、ハイライトはどうなるか。
- 第4章　[画面へ投影する](https://satoooh.github.io/gaussian-splatting-guide/lab/projection/)　近づけたとき、近似と実際の輪郭はどこからずれるか。
- 第4章　[二つのスプラットを重ねる](https://satoooh.github.io/gaussian-splatting-guide/lab/compositing/)　前後を入れ替えても変わらない値はどれか。
- 第4章　[小さな3DGSを回す](https://satoooh.github.io/gaussian-splatting-guide/lab/splat3d/)　深度ソートを切ると、どの向きで破綻するか。
- 第5章　[学習を見る](https://satoooh.github.io/gaussian-splatting-guide/lab/training/)　粒が増えるたびに、どこの細部が現れるかを追う。
- 第9章　[撮影フレームの間を描画する](https://satoooh.github.io/gaussian-splatting-guide/lab/interp/)　粒を混ぜるか、動かすか。フレームを増やすと、ずれはどう減るか。
- 第9章　[4Dガウシアンを時刻で切る](https://satoooh.github.io/gaussian-splatting-guide/lab/spacetime/)　傾きが速度に、時間方向の幅が寿命になる。

実験は素のJavaScriptで動く。Web教科書の数式にはCDNから読み込むKaTeXを使う。手元ではリポジトリのルートで `python3 -m http.server 8000 --bind 127.0.0.1 --directory docs` を実行し、http://127.0.0.1:8000/ を開く。Node.jsのテストは `node --test` で実行できる。

## サンプルコード

- [code/ch08_playcanvas.html](code/ch08_playcanvas.html)　第8章「3DGSのファイル形式と配布: PLY、圧縮、SOG、SPZ、ビューア」
- [code/ch08_spark.html](code/ch08_spark.html)　第8章「3DGSのファイル形式と配布: PLY、圧縮、SOG、SPZ、ビューア」
- [code/ch04_tiny/](code/ch04_tiny/)　第4章「3DGSの描画の仕組み: 投影、画面上の共分散、アルファ合成、タイル」
- [code/ch04_tiny3d/](code/ch04_tiny3d/)　第4章「3DGSの描画の仕組み: 投影、画面上の共分散、アルファ合成、タイル」
- [code/ch05_grad/](code/ch05_grad/)　第5章「3DGSの学習の仕組み: 損失、勾配、Adam、密度制御」
- [code/ch05_real/](code/ch05_real/)　第5章「3DGSの学習の仕組み: 損失、勾配、Adam、密度制御」
- [code/ch05_train/](code/ch05_train/)　第5章「3DGSの学習の仕組み: 損失、勾配、Adam、密度制御」
- [code/ch05_train3d/](code/ch05_train3d/)　第5章「3DGSの学習の仕組み: 損失、勾配、Adam、密度制御」
- [code/ch06_download/](code/ch06_download/)　第6章「3DGSの作り方: 写真の準備、Brushでの学習、SuperSplatでの粒の削除、評価」
- [code/ch08_sizes/](code/ch08_sizes/)　第8章「3DGSのファイル形式と配布: PLY、圧縮、SOG、SPZ、ビューア」
- [code/ch09_tiny4d/](code/ch09_tiny4d/)　第9章「4D Gaussian Splatting（4DGS）の基礎: 時間を表す四つの方式、学習の実験、試し方」

Pythonのコードは標準ライブラリだけで動く。ただし `code/ch05_real/` は、PyTorch、NumPy、Pillowを使う。HTMLの例は、`python3 -m http.server` で配って開く。公開している版は https://satoooh.github.io/gaussian-splatting-guide/examples/ の下にある。

第5章の[実写学習の比較](code/ch05_real/#gsplatとの比較)では、GPUメモリの最大量は自作版が約15.8 GB、gsplatが約0.98 GB（1 GB = 10⁹ バイト）。ログの `peak_gpu_mb` は MiB（2²⁰ バイト）で、1 GiB = 1,024 MiB。

## ライセンス

コードと実験は [MIT License](LICENSE)。実験に同梱した実写のシーンは次のデータから作った。

- [Houseplant](https://marcelpadilla.com/Gaussian_Splat_Object_Dataset/)（Marcel Padilla、[CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)）
- [chili-salmon-bowl](https://huggingface.co/datasets/promc/reconstruction-scenes)（Charin Rungchaowarat、[CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/)）
