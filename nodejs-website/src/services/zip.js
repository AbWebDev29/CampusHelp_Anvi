// A small uncompressed zip writer, so the extension download always matches the files in the repo.
const zlib = require('zlib');

const header = (size, fields) => {
  const buffer = Buffer.alloc(size);
  fields.forEach(([offset, value, bytes]) => buffer.writeUIntLE(value, offset, bytes));
  return buffer;
};

// files: [{ name, data }]
function zip(files) {
  const parts = [];
  const index = [];
  let offset = 0;
  for (const { name, data } of files) {
    const path = Buffer.from(name);
    // version, date (1 January 1980), checksum, stored size, real size, name length
    const shared = (at) => [[at, 20, 2], [at + 8, 33, 2], [at + 10, zlib.crc32(data), 4], [at + 14, data.length, 4], [at + 18, data.length, 4], [at + 22, path.length, 2]];
    const local = header(30, [[0, 0x04034b50, 4], ...shared(4)]);
    index.push(header(46, [[0, 0x02014b50, 4], [4, 20, 2], ...shared(6), [42, offset, 4]]), path);
    parts.push(local, path, data);
    offset += local.length + path.length + data.length;
  }
  const directory = Buffer.concat(index);
  const end = header(22, [[0, 0x06054b50, 4], [8, files.length, 2], [10, files.length, 2], [12, directory.length, 4], [16, offset, 4]]);
  return Buffer.concat([...parts, directory, end]);
}

module.exports = zip;
