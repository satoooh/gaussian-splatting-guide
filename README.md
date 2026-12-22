# Gaussian Splattingを学ぶ

note連載「Gaussian Splattingを学ぶ」のサンプルコードと、ブラウザで動かせる実験。

- [Web教科書（全13章）](https://satoooh.github.io/gaussian-splatting-guide/textbook/) ／ [一粒の59個の数と座標系](https://satoooh.github.io/gaussian-splatting-guide/rosetta/)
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
- 第7章　[3DGS診断クリニック](https://satoooh.github.io/gaussian-splatting-guide/lab/diagnosis/)　六つの症状を教師画像、再現画像、誤差マップで比べる。
- 第8章　[粒を圧縮して比べる](https://satoooh.github.io/gaussian-splatting-guide/lab/quantize/)　料理を同じ視点から描き、残した容量と画素の差を比べる。
- 第9章　[撮影フレームの間を描画する](https://satoooh.github.io/gaussian-splatting-guide/lab/interp/)　粒を混ぜるか、動かすか。フレームを増やすと、ずれはどう減るか。
- 第9章　[4Dガウシアンを時刻で切る](https://satoooh.github.io/gaussian-splatting-guide/lab/spacetime/)　傾きが速度に、時間方向の幅が寿命になる。
- 第10章　[半画素の移動とちらつき](https://satoooh.github.io/gaussian-splatting-guide/lab/sampling/)　同じ粒を半画素動かすと、どれだけ暗くなるか。
- 第11章　[視点と時刻を分けて測る](https://satoooh.github.io/gaussian-splatting-guide/lab/holdout/)　カメラと時刻の表から、評価に使う画像を選ぶ。

実験は素のJavaScriptで動く。Web教科書の数式にはCDNから読み込むKaTeXを使う。手元ではリポジトリのルートで `python3 -m http.server 8000 --bind 127.0.0.1 --directory docs` を実行し、http://127.0.0.1:8000/ を開く。Node.jsのテストは `node --test` で実行できる。

第10章の実験は一次元ガウシアンの画素内平均を64点で近似する。第11章の実験は、第9章の合成シーンを27台×50時刻に分け、学習に使わなかった組の実測平均を表示する。第12章の予測と生成、第13章の活用事例へは[全章の目次](https://satoooh.github.io/gaussian-splatting-guide/textbook/#contents)から進める。

## 圧縮の実験

`docs/lab/quantize/bowl-2000.f32` は料理の2,000反復時の20,825粒。1粒はリトルエンディアンのfloat32を59個。位置xyz、不透明度のロジット、対数スケールxyz、回転wxyz、SHのDC（RGB）、各色15個ずつの高次SHの順に並べた。元データは末尾のchili-salmon-bowl（CC0）。

元の描画は3次、32 bit、削除なし。圧縮後のデータ量は、残す成分を詰めたバイト数に、32 bit以外では列ごとの最小・最大のfloat32を加える。4 bitの端数は最後の1バイトへ切り上げる。位置も含めて一律に丸める教育用の形式で、SPZとSOGの実測は教科書に別記した。PSNRは同一視点の描画を0〜1に収めたRGBで計算する。

## 診断に使う画像

[第6章の手順](https://satoooh.github.io/gaussian-splatting-guide/textbook/#capture)で取得した料理の保持視点 `IMG_20260201_161439.jpg` を使う。`docs/lab/diagnosis/reference.png` は `train_real.py --long-side 300 --iters 0` が出力した写真、`brush-500.png` はBrush 0.3.0が長辺512画素、500反復で同じカメラから描画した画像。出典と利用条件は末尾のchili-salmon-bowlを参照。

診断05の100%がBrushの描画。ほかの症状は写真から作る模式図で、第3・5章の数値は独立した実験の記録。誤差マップは画面上の2枚のRGB絶対差の平均を4倍して白で飽和させる。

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
