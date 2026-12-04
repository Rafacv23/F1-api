import fs from "fs"
import matter from "gray-matter"
import path from "path"
import { format, isValid, parse } from "date-fns"
import { remark } from "remark"
import remarkGfm from "remark-gfm"
import html from "remark-html"
import { ArticleItem } from "@/lib/definitions"

const articlesDirectory = path.join(process.cwd(), "articles")

// Frontmatter dates are "DD-MM-YYYY".
const parseArticleDate = (date: string) => parse(date, "dd-MM-yyyy", new Date())

// Falls back to the raw string so one bad frontmatter date can't break the blog.
export const formatArticleDate = (date: string) => {
  const parsed = parseArticleDate(date)
  return isValid(parsed) ? format(parsed, "MMMM do yyyy") : date
}

export const getAllArticles = (): ArticleItem[] => {
  const fileNames = fs.readdirSync(articlesDirectory)

  const allArticlesData = fileNames.map((fileName) => {
    const id = fileName.replace(/\.md$/, "")

    const fullPath = path.join(articlesDirectory, fileName)
    const fileContents = fs.readFileSync(fullPath, "utf-8")

    const matterResult = matter(fileContents)

    return {
      id,
      title: matterResult.data.title,
      description: matterResult.data.description,
      date: matterResult.data.date,
      category: matterResult.data.category,
      author: matterResult.data.author,
    }
  })

  return allArticlesData.sort(
    (a, b) =>
      parseArticleDate(a.date).getTime() - parseArticleDate(b.date).getTime()
  )
}

const getSortedArticles = (): ArticleItem[] => {
  const fileNames = fs.readdirSync(articlesDirectory)

  const allArticlesData = fileNames.map((fileName) => {
    const id = fileName.replace(/\.md$/, "")

    const fullPath = path.join(articlesDirectory, fileName)
    const fileContents = fs.readFileSync(fullPath, "utf-8")

    const matterResult = matter(fileContents)

    return {
      id,
      title: matterResult.data.title,
      description: matterResult.data.description,
      date: matterResult.data.date,
      category: matterResult.data.category,
      author: matterResult.data.author,
    }
  })

  return allArticlesData.sort((a, b) => {
    const dateOne = parseArticleDate(a.date)
    const dateTwo = parseArticleDate(b.date)
    if (!isValid(dateOne) || !isValid(dateTwo)) {
      console.warn(`Fecha inválida en los artículos: ${a.title} o ${b.title}`)
      return 0 // Si alguna fecha es inválida, se mantiene el orden original
    }

    return dateTwo.getTime() - dateOne.getTime()
  })
}

export const getCategorizedArticles = (): Record<string, ArticleItem[]> => {
  const sortedArticles = getSortedArticles()
  const categorizedArticles: Record<string, ArticleItem[]> = {}

  sortedArticles.forEach((article) => {
    if (!categorizedArticles[article.category]) {
      categorizedArticles[article.category] = []
    }
    categorizedArticles[article.category].push(article)
  })

  return categorizedArticles
}

export const getArticleData = async (id: string) => {
  const fullPath = path.join(articlesDirectory, `${id}.md`)

  const fileContents = fs.readFileSync(fullPath, "utf8")

  const matterResult = matter(fileContents)

  const processedContent = await remark()
    .use(remarkGfm)
    .use(html)
    .process(matterResult.content)

  const contentHtml = processedContent.toString()

  return {
    id,
    contentHtml,
    title: matterResult.data.title,
    description: matterResult.data.description,
    category: matterResult.data.category,
    date: formatArticleDate(matterResult.data.date),
  }
}
