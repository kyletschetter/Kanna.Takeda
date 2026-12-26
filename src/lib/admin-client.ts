// Admin panel client entry. admin.astro imports mountAdmin from here; the
// implementation lives in ./admin/, one concern per module (store, dom,
// errors, fields, login, form, rows, actions, reorder, images, app).
export { mountAdmin } from "./admin/app.ts";