import {negocio, telefonoE164, absoluto} from './negocio';
import servicios from '../data/servicios.json';
import autora from '../data/autora.json';

// Una sola identidad de PZ Design para todo el sitio: los layouts y las páginas apuntan a estos @id.
export const idOrganizacion = absoluto('/#organizacion');
export const idPersona = absoluto(`${autora.ruta}#persona`);

// Redes y horarios solo se emiten cuando negocio.json trae datos (nunca arreglos vacíos ni null).
const redes = negocio.redes as string[];
const horarios = negocio.horarios as unknown as unknown[] | null;
const sameAs = redes.length ? {sameAs: redes} : {};

export const organizacion = {
  '@type': ['Organization', 'LocalBusiness'],
  '@id': idOrganizacion,
  name: negocio.nombre,
  legalName: negocio.razonSocial,
  url: negocio.web,
  telephone: telefonoE164,
  email: negocio.correo,
  foundingDate: String(negocio.fundacion),
  address: {'@type': 'PostalAddress', streetAddress: negocio.direccion.calle, addressLocality: negocio.direccion.comuna, addressRegion: negocio.direccion.region, addressCountry: negocio.direccion.pais},
  geo: {'@type': 'GeoCoordinates', latitude: negocio.geo.latitud, longitude: negocio.geo.longitud},
  hasMap: negocio.mapa,
  areaServed: [
    {'@type': 'City', name: negocio.areaServed.ciudad},
    {'@type': 'State', name: negocio.areaServed.region},
    {'@type': 'Country', name: negocio.areaServed.pais}
  ],
  founder: {'@id': idPersona},
  employee: {'@id': idPersona},
  knowsAbout: negocio.conocimientos,
  hasOfferCatalog: {
    '@type': 'OfferCatalog',
    name: 'Servicios de PZ Design',
    itemListElement: servicios.map(s => ({'@type': 'Service', '@id': absoluto(`/${s.slug}/#servicio`), name: s.titulo, url: absoluto(`/${s.slug}/`), provider: {'@id': idOrganizacion}}))
  },
  ...(horarios?.length ? {openingHoursSpecification: horarios} : {}),
  ...sameAs
};

export const persona = {
  '@type': 'Person',
  '@id': idPersona,
  name: autora.nombre,
  jobTitle: autora.cargo,
  url: absoluto(autora.ruta),
  description: autora.descripcion,
  alumniOf: {'@type': 'CollegeOrUniversity', name: autora.universidad},
  knowsAbout: autora.temas,
  worksFor: {'@id': idOrganizacion},
  ...(autora.foto !== null ? {image: absoluto(autora.foto)} : {}),
  ...(autora.perfiles.length ? {sameAs: autora.perfiles} : {})
};
