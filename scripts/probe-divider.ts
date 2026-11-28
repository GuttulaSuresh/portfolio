// Dev check: SILICON divider mounts, recomputes on input, fits a phone. Text only.
import { openPage } from "./cdp";
for (const [w, h, mobile] of [[1440, 900, false], [375, 800, true]] as const) {
  const p = await openPage(process.argv[2], w, h, { mobile });
  await p.ev(`document.querySelector('[data-host="divider"]').scrollIntoView({block:'center'})`); await Bun.sleep(2000);
  const check = await p.ev(`document.querySelector('.div-check')?.textContent`);
  await p.ev(`(() => { const i = document.querySelector('.div input[type=range]'); i.value = -32768; i.dispatchEvent(new Event('input', {bubbles:true})); })()`);
  const result = await p.ev(`document.querySelector('.div-result').textContent`);
  const num = await p.ev(`document.querySelector('.div input[type=number]').value`);
  console.log(JSON.stringify({ width: w, check, result, num, docW: await p.ev("document.documentElement.scrollWidth"), errors: p.errors }));
  p.close();
}
process.exit(0);
