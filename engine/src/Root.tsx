// Registers the video chosen by the VIDEO env var (render.command asks). Story = src/videos/<VIDEO>/.
import {Composition} from 'remotion';
import {Video, TOTAL} from './engine/render/Video';
export const Root = () => (<>
  <Composition id="Video" component={Video} durationInFrames={TOTAL} fps={30} width={1080} height={1920} />
  <Composition id="Preview" component={Video} durationInFrames={TOTAL} fps={30} width={540} height={960} />
  {/* contact sheet for Faceless Studio's storyboard: --props={"frames":[...]}, picture n is video frame frames[n] */}
  <Composition id="Board" component={Video} fps={30} width={540} height={960} durationInFrames={1} calculateMetadata={({props}) => ({durationInFrames: (props as {frames?: number[]}).frames?.length || 1})} />
</>);
