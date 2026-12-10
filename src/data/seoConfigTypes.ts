export type GuideRoute = `/guides/${string}`;

export type AppRoute =
  | '/'
  | '/about'
  | '/products'
  | '/opportunities/dealership'
  | '/opportunities/cf-agency'
  | '/opportunities/super-stockist'
  | '/opportunities/distributorship'
  | '/investment'
  | '/process'
  | '/locations'
  | '/guides'
  | GuideRoute
  | '/contact'
  | '/privacy-policy'
  | '/terms-and-conditions'
  | '/disclaimer'
  | '/track'
  | '/admin';

export type ResolvedRoute = AppRoute | '/404';

export interface NavigateOptions {
  productCategory?: string;
  trackRefId?: string;
}
