# Buddy Compiler Home Page

This is the home page of buddy compiler.

## Maintaining the site

Reuse content before rewriting it. Keep the original text in `Index.md` and
`Pages/`, the diagrams in `Resources/` and the generated reports in `benchmarks/`.
Change the layout and navigation in `_includes/` and `_data/` rather than
copying a document into a template or a separate search index. The homepage
and getting-started guide share one excerpt from the buddy-mlir example in
`_includes/matmul.mlir`.

With Jekyll and `jekyll-relative-links` installed, run `jekyll serve` to preview.
Run `jekyll build` and `python3 _tests/check_site.py _site` to check the links
and search index before submitting a change.
