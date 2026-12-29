require "jekyll-scholar"

# Use Scholar's parser, filters and dependency tracking, but let Liquid render
# both the year navigation and the paper list from the same ordered groups.
class PublicationGroups < Jekyll::Scholar::BibliographyTag
  def render(context)
    set_context_to(context)
    update_dependency_tree
    papers = cited_entries.map do |entry|
      paper = liquidify(entry)
      paper["abstract"] = paper["abstract"].tr("\u00a0", " ").strip if paper["abstract"]
      paper
    end
    context["publication_count"] = papers.size
    context["publication_groups"] = papers.group_by { |paper| paper["year"] }.sort.reverse
    ""
  end
end

Liquid::Template.register_tag("publication_groups", PublicationGroups)
