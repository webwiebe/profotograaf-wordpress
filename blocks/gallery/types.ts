import type { DisplayAttributes } from './display-options';
import type { ExcludeAttributes } from './exclude';
import type { LookAttributes } from './look-options';

/** A row of the /profotograaf/v1/galleries/{id}/photos REST route. */
export interface PhotoRow {
	id: string;
	title: string;
	alt: string;
	caption: string;
	width: number;
	height: number;
	thumb_url: string;
}

/** A caption and alt text for one photo, matched by the platform photo id. */
export interface ImageText {
	id: string;
	caption?: string;
	alt?: string;
}

/** A row of the /profotograaf/v1/galleries REST route. */
export interface GalleryRow {
	id: string;
	title: string;
	url: string;
	cover_url?: string;
	/** Alt text of the cover photo, when the platform sends one. */
	cover_alt?: string;
	/** Layout of the gallery on Profotograaf, such as parallax. Empty when the platform sends none. */
	layout?: string;
	/** The layout the platform says the embed draws, once it reports one. */
	embed_layout?: string;
	photo_count: number;
	embeddable: boolean;
	available: boolean;
}

// A type alias, not an interface: block attributes must be assignable to an
// index signature.
export type GalleryAttributes = {
	galleryId: string;
	galleryTitle: string;
	galleryUrl: string;
	layout: '' | 'auto' | 'grid' | 'masonry' | 'slideshow' | 'editorial';
	imageText: ImageText[];
} & DisplayAttributes &
	LookAttributes &
	ExcludeAttributes;

/** What the REST layer rejects with. */
export interface RestError {
	code?: string;
	message?: string;
	data?: { status?: number; retry_after?: number; retryable?: boolean };
}
