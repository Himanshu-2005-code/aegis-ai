# Aegis Frontend Development

The Aegis frontend uses Next.js, React, TypeScript, and Tailwind CSS.

## Structure

- src/app/ — application pages
- src/components/ — reusable UI components
- src/lib/api/ — backend API clients and mappers
- src/data/ — domain data and mock fallback services
- src/types/ — frontend domain types

The frontend uses backend data when available while retaining mock fallback behavior for incomplete backend functionality.
