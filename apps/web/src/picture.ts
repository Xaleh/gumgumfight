// Foto da conta: recorta a imagem escolhida no centro (quadrado) e reduz antes de enviar,
// para o servidor guardar poucas dezenas de KB em vez da foto inteira do celular.

/** Lado da foto enviada, em pixels (a maior exibição é de 44 px; sobra para telas de alta densidade). */
const SIZE = 256;

/** Data URL JPEG quadrada da imagem, ou erro se o navegador não conseguir abri-la. */
export async function squarePicture(file: File): Promise<string> {
  const url = URL.createObjectURL(file);
  try {
    const img = new Image();
    img.src = url;
    await img.decode();
    const side = Math.min(img.naturalWidth, img.naturalHeight);
    if (!side) throw new Error('imagem vazia');
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = Math.min(SIZE, side);
    const ctx = canvas.getContext('2d')!;
    // JPEG não tem transparência: o fundo transparente de um PNG ficaria preto.
    ctx.fillStyle = '#fff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(img, (img.naturalWidth - side) / 2, (img.naturalHeight - side) / 2, side, side, 0, 0, canvas.width, canvas.height);
    return canvas.toDataURL('image/jpeg', 0.85);
  } finally {
    URL.revokeObjectURL(url);
  }
}

/** Maior lado da foto de um prêmio, em pixels (a página mostra até ~320 px; sobra para ampliar). */
const PRIZE_SIDE = 1024;

/**
 * Data URL JPEG da foto de um prêmio, inteira (sem recorte) e reduzida para caber em
 * `maxBytes` (o limite do servidor é 500 KB): baixa a qualidade se a foto ainda passar.
 */
export async function prizePhoto(file: File, maxBytes = 480 * 1024): Promise<string> {
  const url = URL.createObjectURL(file);
  try {
    const img = new Image();
    img.src = url;
    await img.decode();
    const { naturalWidth: w, naturalHeight: h } = img;
    if (!w || !h) throw new Error('imagem vazia');
    const scale = Math.min(1, PRIZE_SIDE / Math.max(w, h));
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(w * scale);
    canvas.height = Math.round(h * scale);
    const ctx = canvas.getContext('2d')!;
    ctx.fillStyle = '#fff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
    let quality = 0.85;
    let data = canvas.toDataURL('image/jpeg', quality);
    // Base64: 4 caracteres para cada 3 bytes.
    while ((data.length - data.indexOf(',') - 1) * 0.75 > maxBytes && quality > 0.4) {
      quality -= 0.15;
      data = canvas.toDataURL('image/jpeg', quality);
    }
    return data;
  } finally {
    URL.revokeObjectURL(url);
  }
}

/** Maior lado da logo do playmat, em pixels (na mesa ela ocupa bem menos; sobra para telas de alta densidade). */
const LOGO_SIDES = [512, 384, 256];

/** Bytes de uma data URL em base64 (4 caracteres para cada 3 bytes). */
const dataUrlBytes = (data: string) => (data.length - data.indexOf(',') - 1) * 0.75;

/**
 * Data URL da logo do playmat: inteira (sem recorte), com a transparência mantida e reduzida para caber
 * em `maxBytes` (o limite do servidor é 512 KB). PNG enquanto couber; se não, WebP e depois um lado menor.
 */
export async function playmatLogo(file: File, maxBytes = 480 * 1024): Promise<string> {
  const url = URL.createObjectURL(file);
  try {
    const img = new Image();
    img.src = url;
    await img.decode();
    const { naturalWidth: w, naturalHeight: h } = img;
    if (!w || !h) throw new Error('imagem vazia');
    let last = '';
    for (const side of LOGO_SIDES) {
      const scale = Math.min(1, side / Math.max(w, h));
      const canvas = document.createElement('canvas');
      canvas.width = Math.max(1, Math.round(w * scale));
      canvas.height = Math.max(1, Math.round(h * scale));
      const ctx = canvas.getContext('2d')!;
      ctx.imageSmoothingQuality = 'high';
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      // Onde o navegador não gera WebP (Safari), `toDataURL` devolve PNG de novo.
      for (const data of [canvas.toDataURL('image/png'), canvas.toDataURL('image/webp', 0.9)]) {
        if (dataUrlBytes(data) <= maxBytes) return data;
        last = data;
      }
    }
    // Não coube nem no menor lado: o servidor responde que a imagem é grande demais.
    return last;
  } finally {
    URL.revokeObjectURL(url);
  }
}

/** Lado da logo do bando, em pixels (ela aparece do tamanho de um emoji; na página do bando, com 72 px). */
const CREW_LOGO_SIDES = [128, 96, 64];

/**
 * Data URL da logo do bando: recortada no centro (quadrada), com a transparência mantida e reduzida para caber em
 * `maxBytes` (o limite do servidor é 128 KB). PNG enquanto couber; se não, WebP e depois um lado menor.
 */
export async function crewLogo(file: File, maxBytes = 120 * 1024): Promise<string> {
  const url = URL.createObjectURL(file);
  try {
    const img = new Image();
    img.src = url;
    await img.decode();
    const side = Math.min(img.naturalWidth, img.naturalHeight);
    if (!side) throw new Error('imagem vazia');
    let last = '';
    for (const size of CREW_LOGO_SIDES) {
      const canvas = document.createElement('canvas');
      canvas.width = canvas.height = Math.min(size, side);
      const ctx = canvas.getContext('2d')!;
      ctx.imageSmoothingQuality = 'high';
      ctx.drawImage(img, (img.naturalWidth - side) / 2, (img.naturalHeight - side) / 2, side, side, 0, 0, canvas.width, canvas.height);
      // Onde o navegador não gera WebP (Safari), `toDataURL` devolve PNG de novo.
      for (const data of [canvas.toDataURL('image/png'), canvas.toDataURL('image/webp', 0.9)]) {
        if (dataUrlBytes(data) <= maxBytes) return data;
        last = data;
      }
    }
    return last;
  } finally {
    URL.revokeObjectURL(url);
  }
}

/** Maior lado da foto do comprovante de um Pix, em pixels (o texto continua legível). */
const RECEIPT_SIDE = 1800;

/**
 * Comprovante de pagamento como data URL: a foto (print do app do banco) vira JPEG reduzido, para caber em `maxBytes`
 * (o limite do servidor é 3 MB); o PDF vai como está.
 */
export async function receiptFile(file: File, maxBytes = 1536 * 1024): Promise<string> {
  if (file.type === 'application/pdf' || /\.pdf$/i.test(file.name)) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result).replace(/^data:[^;,]*/, 'data:application/pdf'));
      reader.onerror = () => reject(reader.error ?? new Error('arquivo ilegível'));
      reader.readAsDataURL(file);
    });
  }
  const url = URL.createObjectURL(file);
  try {
    const img = new Image();
    img.src = url;
    await img.decode();
    const { naturalWidth: w, naturalHeight: h } = img;
    if (!w || !h) throw new Error('imagem vazia');
    const scale = Math.min(1, RECEIPT_SIDE / Math.max(w, h));
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(w * scale);
    canvas.height = Math.round(h * scale);
    const ctx = canvas.getContext('2d')!;
    ctx.fillStyle = '#fff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
    let quality = 0.88;
    let data = canvas.toDataURL('image/jpeg', quality);
    while ((data.length - data.indexOf(',') - 1) * 0.75 > maxBytes && quality > 0.5) {
      quality -= 0.1;
      data = canvas.toDataURL('image/jpeg', quality);
    }
    return data;
  } finally {
    URL.revokeObjectURL(url);
  }
}
