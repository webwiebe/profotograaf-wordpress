import metadata from './block.json';
import Edit from './edit';
import './editor.css';
import { installPostId } from '../post-id';
import { registerServerRenderedBlock } from '../register';
import type { GalleryAttributes } from './types';

// The picker's routes check that the caller can edit the post being edited.
installPostId();

// Rendered on the server (Gallery_Renderer), so there is nothing to save.
registerServerRenderedBlock< GalleryAttributes >( metadata.name, {
	edit: Edit,
} );
