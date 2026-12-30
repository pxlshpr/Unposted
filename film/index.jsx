// The film for Remotion: it asks for one picture after the other, and story.js turns GSAP's clock to each.
import { useLayoutEffect, useRef } from 'react';
import { AbsoluteFill, Composition, continueRender, delayRender, cancelRender, registerRoot, staticFile, useCurrentFrame } from 'remotion';
import '../web/look.css';
import '../web/instagram.css';
import '../web/devices.css';
import './film.css';
import { film, FPS, H, LAST, W } from './story.js';

const picture = async (f) => { const i = Object.assign(new Image(), { src: staticFile(f) }); await i.decode(); return i; };

function Film({ list, reel }) {
  const root = useRef(null), made = useRef(null), frame = useCurrentFrame();
  useLayoutEffect(() => {
    const wait = delayRender(`Picture ${frame}`), make = async () => film(root.current, { list, src: staticFile, reel: { fps: reel.fps, pics: await Promise.all(reel.pics.map(picture)) } });
    (async () => {
      made.current ??= make();
      if (!(await made.current).seek(frame)) { made.current = make(); (await made.current).seek(frame); }      // an earlier one than the last: from the beginning again
      continueRender(wait);
    })().catch(cancelRender);
  }, [frame, list, reel]);
  return <AbsoluteFill><div ref={root} /></AbsoluteFill>;
}

registerRoot(() => <Composition id="film" component={Film} width={W} height={H} fps={FPS} durationInFrames={LAST * FPS} defaultProps={{ list: null, reel: { fps: 30, pics: [] } }} />);
