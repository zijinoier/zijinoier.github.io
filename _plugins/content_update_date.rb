require "open3"

module SiteContentDate
  # Published writing, site information, and the downloadable CV.
  PATHS = %w[_pages _posts _news _bibliography _data _config.yml assets/pdf blog news.html].freeze

  def self.for(source, known_date)
    return known_date unless File.exist?(File.join(source, ".git"))

    output, status = Open3.capture2(
      "git", "-C", source, "log", "-1", "--format=%cs", "--", *PATHS,
      err: File::NULL
    )
    stamp = output.strip
    return known_date unless status.success? && stamp.match?(/\A\d{4}-\d{2}-\d{2}\z/)

    [stamp, known_date].compact.max
  rescue Errno::ENOENT
    known_date
  end
end

Jekyll::Hooks.register :site, :post_read do |site|
  site.config["content_updated_on"] = SiteContentDate.for(site.source, site.data.dig("site_details", "updated_on"))
end
