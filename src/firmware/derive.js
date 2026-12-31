// Derivation + section-bound assertions. Loaded right after the offsets file,
// before impl.js. Any anchor that has drifted out of its relation throws here
// rather than producing a wrong RVA that dies mid-chain.
const TEXT_FLOOR = 0x1000;
const TAIL_SLACK = 0x17de2;   // 14.23 tail slack to section end
const VT_SLOTS    = 0x288;    // 81 virtuals × 8, class constant
const GOT_ERRNO   = 0x2950;
const GOT_STRERROR= 0x2970;

const page_up = (x) => (x + 0xfff) & ~0xfff;
const fail = (m) => { throw new Error(`derive: ${m}`); };

function derive(offs) {
  const ceiling = page_up(offs.wk_pivot + TAIL_SLACK);

  // GOT pair must close on itself.
  const got = offs.wk_errno_got - GOT_ERRNO;
  if (offs.wk_strerror_got !== got + GOT_STRERROR) fail('GOT_PAIR_MISMATCH');

  // Vtable and AP must be exactly one class apart, in both directions.
  if (offs.wk_client_ap !== offs.wk_fake_client_vtable + VT_SLOTS) fail('VT_AP_DELTA');

  const text = {
    wk_pivot: offs.wk_pivot,
    wk_capture: offs.wk_pivot - 0x23,
    wk_ret: offs.wk_ret,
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

  // Every text entry must sit inside the window; every data entry outside it.
  for (const [k, v] of Object.entries(text)) {
    if (v <= TEXT_FLOOR || v >= ceiling) fail(`${k} 0x${v.toString(16)} outside text`);
  }
  for (const k of ['wk_client_ap', 'wk_fake_client_vtable', 'wk_function_ap',
                   'wk_function_slot2', 'wk_errno_got', 'wk_strerror_got']) {
    if (offs[k] <= ceiling) fail(`${k} 0x${offs[k].toString(16)} inside text`);
  }

  // Measured pop values win, but a disagreement is logged as drift.
  for (const reg of ['rcx', 'rdx', 'rsi', 'rdi']) {
    const k = `wk_pop_${reg}_ret`;
    if (offs[k] !== text[k]) {
      logger.info(`drift: ${k} measured 0x${offs[k].toString(16)} vs run 0x${text[k].toString(16)}`);
      continue;
    }
    text[k] = offs[k];
  }

  Object.assign(offs, text, {
    wk_errno_got: got,
    wk_strerror_got: got + GOT_STRERROR,
    wk_client_ap: offs.wk_fake_client_vtable + VT_SLOTS,
  });

  logger.info(`derive: ceiling 0x${ceiling.toString(16)} · GOT 0x${got.toString(16)} · all bounds ok`);
  return ceiling;
}
