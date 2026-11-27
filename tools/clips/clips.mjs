// One entry per clip: the page it starts on, and what the cursor does. Numbers on screen come from the demo data.
export const aiSessions = {
  start: 'sessions',
  run: async (h) => {
    const row = '#view [data-open^="left-s-9999"]', stop = row + ' [data-run]';
    h.caption('You closed the AI chat.<br><b>Its dev server didn’t stop.</b>');
    h.zoom(row, 1.22, 10, 0.6, 0.5);
    await h.move(row, 900, 0.3);
    await h.wait(900);
    await h.caption('Sweepy shows what each closed session left running');
    await h.click(row);
    h.zoom(null, 1, 10);
    await h.wait(1500);
    await h.caption('Dev servers, tunnels, browsers · ports, memory, age');
    await h.scroll('#inspect', 460, 1000);
    await h.wait(1100);
    document.querySelector('#inspect').close();
    await h.caption('<b>Stop them all in one click</b>');
    await h.zoom(stop, 1.7, 700, 0.5, 0.5);
    await h.move(stop, 600);
    await h.wait(200);
    await h.click(stop);
    await h.wait(700);
    await h.caption('<b>Stopped. 624 MB of memory back.</b>');
    await h.wait(1600);
    await h.end('AI Sessions', 'Free for Mac');
    await h.wait(2000);
  },
};
