// 画素中心は整数。粒の中心を0から1まで動かす。各画素は幅1の区間。
export function sampleRow(position, sigma) {
  const center = [], area = [];
  const weight = x => Math.exp(-0.5 * ((x - position) / sigma) ** 2);
  for (let pixel = -4; pixel <= 5; pixel++) {
    center.push(weight(pixel));
    let sum = 0;
    for (let j = 0; j < 64; j++) sum += weight(pixel - 0.5 + (j + 0.5) / 64);
    area.push(sum / 64);
  }
  return { center, area };
}

// 第9章の合成実験。カメラも時刻も0始まり。ビット0は未学習カメラ、ビット1は未学習時刻。
export function partition(camera, frame) {
  return Number([3, 14, 22].includes(camera)) + 2 * Number(frame % 5 === 2);
}

// 同じ4Dモデルの各評価集合に対する平均PSNR（dB）。学習集合は評価対象外。
export const groupScores = [null, 32.33, 40.03, 31.76];
