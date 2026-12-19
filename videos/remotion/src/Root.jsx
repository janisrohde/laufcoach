import React from 'react';
import {Composition, staticFile} from 'remotion';
import {Uebung} from './Uebung.jsx';

// Props: {id: 'a7'} -> laedt public/uebungen/<id>/script.json + frames/meta.json
export const Root = () => (
  <Composition id="Uebung" component={Uebung} width={1080} height={1080} fps={30} durationInFrames={30}
    defaultProps={{id: 'a7', script: {elements: []}, meta: {frames: []}}}
    calculateMetadata={async ({props}) => {
      const script = await (await fetch(staticFile(`uebungen/${props.id}/script.json`))).json();
      const meta = await (await fetch(staticFile(`uebungen/${props.id}/frames/meta.json`))).json();
      return {durationInFrames: meta.frames.length, props: {...props, script, meta}};
    }} />
);
