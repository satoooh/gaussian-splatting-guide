// 表示用に料理の中央を切り出した範囲。第5章の測定値はログから抜粋し、模式図とは独立に扱う。
export const width = 225, height = 180;
export const heldOut = [24.41, 23.88, 23.90, 23.83, 23.82, 23.73];

export const cases = [
  {
    id: 'pose', title: '輪郭が二重', label: 'カメラの横ずれ',
    value: n => '撮影距離の ' + n + '%',
    clue: '皿の左端に注目。ずれを戻すと、二本の線が一本になる。',
    cause: 'カメラ姿勢がずれると、同じ縁を別の場所にも描こうとする。第3・5章の実験では4枚のカメラを5%動かしても、保持7視点の平均PSNRの差はわずか0.17 dBだった。',
    check: 'カメラの並びに飛びがないか、疎な点群と重ねて調べる。',
    fix: '登録をやり直し、同じ視点の縁を拡大して比べる。',
  },
  {
    id: 'overfit', title: '学習後に悪化', label: '第5章の実測値',
    value: n => (5000 * (n + 1)).toLocaleString('ja-JP') + ' 反復　保持視点 ' + heldOut[n].toFixed(2) + ' dB',
    clue: '5,000反復と最後を比べよう。グラフは保持7視点の実測値。上の筋は、写真への合わせすぎを強調した模式図だ。',
    cause: '同じ写真に合わせ込みすぎる過学習を疑う。この料理では学習視点のPSNRが上がる一方で、保持視点では5,000反復で最高になった。',
    check: '学習視点と保持視点の推移を分け、リセット直後の落ち込みを除いて比べる。',
    fix: '早い段階の保存結果と最終結果を同じ保持視点で比べ、使うモデルを選ぶ。',
  },
  {
    id: 'coverage', title: '回すと崩れる', label: '撮影範囲の内から外へ',
    clue: '右端から皿が引き伸ばされる。元の位置に戻るとどうなるだろうか。',
    cause: '写真の画角を空間に広げた範囲を視錐台（フラスタム）と呼ぶ。どのカメラにも写らなかった面や、見る方向が偏った面では、形と色を決める手がかりが少ない。',
    check: '崩れる面がどの写真に写っているか、撮影位置と向きから調べる。',
    fix: '見せたい側からも重なりを保って撮り足す。難しければ閲覧角度を絞る。',
  },
  {
    id: 'floater', title: '空中に粒が浮く', label: '視点を横に動かす',
    clue: '皿に対して手前の塊だけが大きく動く。表面に付いた模様とは動きが違う。',
    cause: '物の表面から離れて残った粒をフローターと呼ぶ。反射や動く物、対応のずれを、空中に置いた粒で埋め合わせることがある。',
    check: '複数の方向から、疑わしい粒が被写体と離れているか確認する。',
    fix: '元のモデルを残して対象だけを非表示にし、別の方向で穴が開かないか確かめる。',
  },
  {
    id: 'detail', title: '細部がにじむ', label: 'Brushの描画を混ぜる割合',
    value: n => n * 20 + '%',
    clue: '緑の葉の縁や木目を見比べよう。100%がBrushで500反復した実際の描画だ。',
    cause: '高周波の模様に対して粒が大きいと、分割が足りず細部がにじむことがある。ピント、入力解像度、学習時間も候補だ。この画像だけでは原因を一つに絞れない。',
    check: '元の写真で木目が解像しているか、学習に使った画像の大きさで確かめる。',
    fix: '入力解像度を固定し、密度制御や粒の上限を一つだけ変えて比較する。',
  },
  {
    id: 'sh', title: '色がちらつく', label: '視線の角度',
    value: n => n * 12 + '°',
    clue: '輪郭は止まったまま、皿の手前の明るさだけが変わる。',
    cause: 'SH（球面調和関数）は見る方向に応じて色を変える。学習写真の露出差や反射が係数に入り込むと、不自然な色の変化が出ることがある。',
    check: '同じ軌道でSHの次数を0に下げ、変化が残るか確認する。',
    fix: '露出とホワイトバランスをそろえ、反射の見え方を複数の方向から撮る。',
  },
];

const bell = (x, y) => Math.exp(-0.5 * (x * x + y * y));

// 実写を基に症状を一つずつ強調する。姿勢を再推定したり、モデルを再学習したりはしない。
export function frames(teacher, brush, id, level) {
  const render = teacher.slice(), error = new Uint8ClampedArray(teacher.length);
  const t = level / 5;
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const at = (y * width + x) * 4;
      let from = teacher, sample = at, mix = 0, light = 0;
      switch (id) {
        case 'pose':
          sample += 4 * Math.round(Math.min(width - x - 1, 12 * t));
          mix = 0.46;
          break;
        case 'overfit':
          light = 90 * t * Math.sin(x * 1.8 + y * 0.45) * bell((x - 125) / 45, (y - 86) / 34);
          break;
        case 'coverage': {
          const edge = width - 1 - Math.round(83 * t);
          if (x > edge) {
            const shift = Math.round((x - edge) * (0.86 + 0.12 * Math.sin(y * 0.47)));
            sample -= 4 * shift;
            mix = 1;
          }
          break;
        }
        case 'floater':
          light = t * (166 * bell((x - 40 - 35 * t) / 8, (y - 67) / 4)
            + 115 * bell((x - 26 - 35 * t) / 4, (y - 76) / 9));
          break;
        case 'detail':
          from = brush;
          mix = t;
          break;
        case 'sh':
          // 視線方向に依存する成分だけを変えて、位置のずれと区別する。
          light = 158 * Math.sin(t * Math.PI / 3) * bell((x - 100) / 36, (y - 146) / 9);
          break;
      }
      let sum = 0;
      for (let c = at; c < at + 3; c++) {
        render[c] = teacher[c] * (1 - mix) + from[sample++] * mix + light;
        sum += Math.abs(teacher[c] - render[c]);
      }
      const value = Math.min(255, Math.round(4 * sum / 3));
      error[at] = error[at + 1] = error[at + 2] = value;
      error[at + 3] = 255;
    }
  }
  return { render, error };
}
