// callouts.js — the big centre-screen callout (§2.7), one at a time, 2.5 s.
// Only BLACKOUT vocabulary: grid, battery, flare, fire, beacon, raid.
// Terms from the two rejected themes are banned everywhere in this game,
// including comments — see concept-plan §2.7 for the banned list.
// Pilar 3 note: the callout already wore the warm palette (amber title
// on a black stroke), so the restyle is only the subtitle ink — warm
// parchment instead of cold white — to match the rest of the HUD.
window.B2031 = window.B2031 || {};

B2031.Callouts = {
  DURATION: 2.8,
  show: function (st, txt, sub) {
    st.callout = { txt: txt, sub: sub || '', t: 0 };
  },
  update: function (st, dt) {
    if (st.callout.t < this.DURATION) st.callout.t += dt;
  },
  // Drawn by main.js into the callout text objects.
  render: function (st, big, small) {
    if (st.callout.t >= this.DURATION || !st.callout.txt) {
      big.setText(''); small.setText('');
      return;
    }
    const fade = st.callout.t > this.DURATION - 0.5 ? 1 - (st.callout.t - (this.DURATION - 0.5)) / 0.5 : 1;
    big.setText(st.callout.txt);
    big.setColor('#ff9f1c');
    big.setAlpha(fade);
    small.setText(st.callout.sub);
    small.setColor('#f2e8d5');
    small.setAlpha(fade);
  },
};
