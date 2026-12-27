// Wraps H.264 frames as an MP4: one video track, index first so that it can start playing before it has all arrived.
// frames: [{data, key, at}] in the order they were encoded, with at = the frame's place in the film. desc: the encoder's avcC record
export function mp4(frames, desc, w, h, fps, colour) {
  const U = 256,
    n = frames.length,
    end = n * U,
    flat = a => Uint8Array.from(a.flat(9)),
    u32 = (...v) => v.map(x => [x >>> 24, (x >>> 16) & 255, (x >>> 8) & 255, x & 255]),
    z = k => Array(k).fill(0),
    str = t => [...t].map(c => c.charCodeAt(0));
  const box = (t, ...p) => {
    const b = p.map(q => (q instanceof Uint8Array ? q : flat([q]))),
      o = new Uint8Array(b.reduce((m, q) => m + q.length, 8));
    o.set(flat([u32(o.length), str(t)]));
    let i = 8;
    for (const q of b) {
      o.set(q, i);
      i += q.length;
    }
    return o;
  };
  const M = u32(65536, 0, 0, 0, 65536, 0, 0, 0, 0x40000000),
    late = Math.max(0, ...frames.map((f, i) => i - f.at)),
    keys = frames.flatMap((f, i) => (f.key ? [i + 1] : []));
  const avc1 = box(
    'avc1',
    u32(0, 1, 0, 0, 0, 0),
    u32((w << 16) | h, 0x480000, 0x480000, 0),
    [0, 1],
    z(32),
    [0, 24, 255, 255],
    box('avcC', desc),
    ...(colour
      ? [
          box(
            'colr',
            str('nclx'),
            colour.slice(0, 3).map(c => [0, c]),
            [colour[3] ? 128 : 0],
          ),
        ]
      : []),
  );
  const moov = at =>
    box(
      'moov',
      box('mvhd', u32(0, 0, 0, fps * U, end, 65536), [1, 0], z(10), M, z(24), u32(2)),
      box(
        'trak',
        box('tkhd', u32(3, 0, 0, 1, 0, end), z(16), M, u32(w << 16, h << 16)),
        // Encoders may send frames out of order. Then each one's delay is listed, and the film starts at the first frame shown
        ...(late ? [box('edts', box('elst', u32(0, 1, end, late * U, 65536)))] : []),
        box(
          'mdia',
          box('mdhd', u32(0, 0, 0, fps * U, end, 0x55c40000)),
          box('hdlr', u32(0, 0), str('vide'), z(12), str('Video'), [0]),
          box(
            'minf',
            box('vmhd', u32(1, 0, 0)),
            box('dinf', box('dref', u32(0, 1), box('url ', u32(1)))),
            box(
              'stbl',
              box('stsd', u32(0, 1), avc1),
              box('stts', u32(0, 1, n, U)),
              box('stss', u32(0, keys.length, ...keys)),
              ...(late ? [box('ctts', u32(0, n, ...frames.flatMap((f, i) => [1, (f.at - i + late) * U])))] : []),
              box('stsc', u32(0, 1, 1, n, 1)),
              box('stsz', u32(0, 0, n, ...frames.map(f => f.data.length))),
              box('stco', u32(0, 1, at)),
            ),
          ),
        ),
      ),
    );
  const head = box('ftyp', str('isom'), u32(512), str('isomiso2avc1mp41')),
    total = frames.reduce((m, f) => m + f.data.length, 8);
  return [head, moov(head.length + moov(0).length + 8), flat([u32(total), str('mdat')]), ...frames.map(f => f.data)];
}
