// Derivation + section-bound assertions. Loaded right after the offsets file,
// before impl.js. Any anchor that has drifted out of its relation throws here
// rather than producing a wrong RVA that dies mid-chain.
//
// Three address classes, all validated:
//   text      RVA into libwebkit text,   [0x1000, ceiling)
//   data      RVA into libwebkit .data,  (ceiling, …]
//   libkernel separate module, own base — exempt from the window
// wk_function_slot2 is text: it is the pointer *stored* in slot 2, while the
// slot itself (wk_function_ap + 2×8) is the data-side address.
const TEXT_FLOOR = 0x1000;
const TAIL_SLACK = 0x17de2;   // 14.23 tail slack to section end
const VT_SLOTS    = 0x288;    // 81 virtuals × 8, class constant
const GOT_ERRNO   = 0x2950;
const GOT_STRERROR= 0x2970;

const TEXT_FIELDS = [
  'wk_client_font_property_changed', 'wk_pivot', 'wk_capture', 'wk_ret',
  'wk_pop_rax_ret', 'wk_pop_rcx_ret', 'wk_pop_rdx_ret', 'wk_pop_rsi_ret',
  'wk_pop_rdi_ret', 'wk_pop_r8_ret', 'wk_pop_r9_ret', 'wk_pop_rsp_ret',
  'wk_store_rax_ret', 'wk_mov_rax_ptr_rdi', 'wk_mov_rdi_rax',
  'wk_mov_rdx_rax', 'wk_function_slot2',
];
const DATA_FIELDS = [
  'wk_client_ap', 'wk_fake_client_vtable', 'wk_function_ap',
  'wk_errno_got', 'wk_strerror_got',
];

const page_up = (x) => (x + 0xfff) & ~0xfff;
const fail = (m) => { throw new Error(`derive: ${m}`); };

function derive(offs) {
  const ceiling = page_up(offs.wk_pivot + TAIL_SLACK);

  // GOT pair must close on itself.
  const got = offs.wk_errno_got - GOT_ERRNO;
  if (offs.wk_strerror_got !== got + GOT_STRERROR) fail('GOT_PAIR_MISMATCH');

  // Vtable and AP must be exactly one class apart.
  if (offs.wk_client_ap !== offs.wk_fake_client_vtable + VT_SLOTS) fail('VT_AP_DELTA');

  // Slot 2 must be reachable: pointer in text, slot address in data.
  if (offs.wk_function_ap + 0x10 <= ceiling) fail('SLOT2_ADDR_NOT_DATA');

  const text = {
    wk_capture: offs.wk_pivot - 0x23,
    wk_pop_rax_ret: offs.wk_ret - 1,
    wk_pop_rcx_ret: offs.wk_ret - 2,
    wk_pop_rdx_ret: offs.wk_ret - 3,
    wk_pop_rsi_ret: offs.wk_ret - 4,
    wk_pop_rdi_ret: offs.wk_ret - 5,
    wk_pop_r8_ret: offs.wk_ret,
    wk_pop_r9_ret: offs.wk_ret,
    wk_pop_rsp_ret: offs.wk_ret,
    wk_mov_rax_ptr_rdi: offs.wk_ret,
    wk_mov_rdi_rax: offs.wk_ret,
    wk_mov_rdx_rax: offs.wk_ret,
  };

  // Measured pop values win over the computed run, but never silently.
  for (const reg of ['rcx', 'rdx', 'rsi', 'rdi']) {
    const k = `wk_pop_${reg}_ret`;
    if (offs[k] !== text[k]) {
      logger.info(`drift: ${k} measured 0x${offs[k].toString(16)} vs run 0x${text[k].toString(16)}`);
    }
    text[k] = offs[k];
  }

  Object.assign(offs, text, {
    wk_errno_got: got,
    wk_strerror_got: got + GOT_STRERROR,
    wk_client_ap: offs.wk_fake_client_vtable + VT_SLOTS,
  });

  for (const k of TEXT_FIELDS) {
    if (offs[k] <= TEXT_FLOOR) fail(`${k} 0x${offs[k].toString(16)} below text floor`);
    if (offs[k] >= ceiling) fail(`${k} 0x${offs[k].toString(16)} not in text`);
  }
  for (const k of DATA_FIELDS) {
    if (offs[k] <= ceiling) fail(`${k} 0x${offs[k].toString(16)} not in data`);
  }

  logger.info(`derive: ceiling 0x${ceiling.toString(16)} · GOT 0x${got.toString(16)} · all classes ok`);
  return ceiling;
}
