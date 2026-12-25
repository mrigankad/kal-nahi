/** Sharing is handled on the phone by public/share-worker.js. If that is not ready yet, the camera opens. The file is not read here. */
export const POST = (req: Request) => Response.redirect(new URL('/#photo', req.url), 303);
