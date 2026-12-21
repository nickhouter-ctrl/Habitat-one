// De pagina zet een eigen `openGraph` (titel/description per taal). In Next 16
// vervangt dat het openGraph-object van de layout volledig (shallow merge), dus
// het file-based beeld uit app/[locale]/opengraph-image.tsx viel weg: geen
// og:image. Een file-based beeld op dít segment wint weer van de pagina-
// metadata (zie generate-metadata.md: "File-based metadata has the higher
// priority") — zelfde beeld, geen hardgecodeerde URL met hash.
export { default, alt, size, contentType } from "../opengraph-image";
