import React, { useState } from 'react';
import { assetUrl, publicUrl } from '../lib/api';

const PLACEHOLDER_IMAGE = publicUrl('placeholder.svg');

const Picture = ({ src, alt, className, imgClassName, fit, ...rest }) => {
    const [failed, setFailed] = useState(false);
    const [loaded, setLoaded] = useState(false);
    const shown = failed ? PLACEHOLDER_IMAGE : src;

    return (
        <div className={`relative overflow-hidden bg-neutral-100 dark:bg-neutral-800 ${className}`}>
            {!loaded && <div className="absolute inset-0 skeleton" aria-hidden="true" />}
            <img
                src={shown}
                alt={alt}
                loading="lazy"
                decoding="async"
                referrerPolicy="no-referrer"
                onLoad={() => setLoaded(true)}
                onError={() => {
                    if (!failed) {
                        setFailed(true);
                        setLoaded(false);
                    } else {
                        setLoaded(true); // even the placeholder failed: stop the skeleton
                    }
                }}
                className={`w-full h-full ${fit === 'contain' ? 'object-contain' : 'object-cover'} transition-opacity duration-500 ${loaded ? 'opacity-100' : 'opacity-0'} ${imgClassName}`}
                {...rest}
            />
        </div>
    );
};

// Product photo with a loading skeleton and a graceful fallback when the file is
// missing or the URL is broken (never an empty box or a broken-image icon).
// Keyed by src, so an in-place image edit resets the loading/fallback state.
const ProductImage = ({ src, alt = '', className = '', imgClassName = '', fit = 'cover', ...rest }) => {
    const wanted = assetUrl(src) || PLACEHOLDER_IMAGE;
    return <Picture key={wanted} src={wanted} alt={alt} className={className} imgClassName={imgClassName} fit={fit} {...rest} />;
};

export default ProductImage;
