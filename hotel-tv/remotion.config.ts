import {Config} from '@remotion/cli/config';
import path from 'path';
import webpack from 'webpack';
// Mac and Windows: use the GPU (Metal, Direct3D). Other systems keep Remotion's default.
if (process.platform !== 'linux') Config.setChromiumOpenGlRenderer('angle');
// @story = $VIDEO_DIR (a video's own folder, e.g. ~/faceless-shorts/ancient-jar/story) or src/videos/<VIDEO> (render.command sets VIDEO).
// LIGHT: REMOTION_LOOK=lite (default) | full. "full" swaps engine/chars for engine/chars_full (face light + brush line weight).
Config.overrideWebpackConfig((c) => {
  const v = process.env.VIDEO || '01_example';
  const full = process.env.REMOTION_LOOK === 'full';
  const plugins = full ? [...(c.plugins ?? []), new webpack.NormalModuleReplacementPlugin(/(^|\/)chars\/(rig|charparts|faceLight)$/, (r: any) => { r.request = r.request.replace(/chars\/(rig|charparts|faceLight)$/, 'chars_full/$1'); })] : c.plugins;
  return {...c, plugins, resolve: {...c.resolve, alias: {...(c.resolve?.alias ?? {}), '@story': process.env.VIDEO_DIR ? path.resolve(process.env.VIDEO_DIR) : path.resolve(process.cwd(), 'src/videos', v)}}};
});
