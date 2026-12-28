import rawArticles from '../../data/articles.json';
import { Article } from '../types/archive';

export const ARTICLES: Article[] = rawArticles as Article[];

export const ARTICLE_MAP: Record<string, Article> = Object.fromEntries(
  ARTICLES.map((article) => [article.id, article])
);
