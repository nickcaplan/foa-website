export interface SupporterLogo {
  src: string;
  alt: string;
  width: number;
  height: number;
}

export interface Supporter {
  id: string;
  tile: "light" | "dark" | "cream" | "monogram" | "bakery";
  logo: SupporterLogo;
}

/* The Christmas Fayre supporters, in the order they appear on the Supporters
   page. The homepage thank-you hero renders its sponsor strip from this same
   list so the two can never drift apart. */
export const supporters: Supporter[] = [
  { id: "kinderzimmer", tile: "light", logo: { src: "/sponsors/kinderzimmer-mark.svg", alt: "Kinderzimmer", width: 28, height: 35 } },
  { id: "ottershaw", tile: "dark", logo: { src: "/sponsors/ottershaw-christmas-tree-farm.png", alt: "Ottershaw Christmas Tree Farm", width: 300, height: 422 } },
  { id: "glitter", tile: "light", logo: { src: "/brand/glitter-tree.webp", alt: "The Glitter Tree", width: 96, height: 96 } },
  { id: "galeta", tile: "cream", logo: { src: "/sponsors/galeta.svg", alt: "Galeta", width: 127, height: 31 } },
  { id: "w3colour", tile: "light", logo: { src: "/sponsors/w3-colour.svg", alt: "W3 Colour", width: 248, height: 148 } },
  { id: "moores", tile: "light", logo: { src: "/sponsors/moores-tree-company.jpg", alt: "Moore's Tree Company", width: 569, height: 218 } },
  { id: "giardina", tile: "monogram", logo: { src: "/sponsors/giardina-monogram.svg", alt: "Giardina Family Butchers", width: 64, height: 64 } },
  { id: "gingerbread", tile: "bakery", logo: { src: "/sponsors/ginger-bread-man-bakery.png", alt: "The Ginger Bread Man Bakery", width: 640, height: 432 } },
];
