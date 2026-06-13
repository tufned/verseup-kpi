interface Supporter {
  name: string;
  logoSrc: string;
  url?: string;
}

export const getSupporters = (): Supporter[] => [
  {
    name: "Ideas Center UCU",
    logoSrc: "/images/logos/ideaslab.png",
    url: "https://ideascenter.ucu.edu.ua/"
  }
];
