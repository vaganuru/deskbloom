require "rails_helper"

RSpec.describe "Single page app" do
  let(:html) { { "Accept" => "text/html" } }

  it "tells you to build the frontend when it is missing" do
    allow(Rails).to receive(:public_path).and_return(Rails.root.join("tmp/no-public"))
    get "/settings", headers: html
    expect(response).to have_http_status(:not_found)
    expect(response.body).to include("npm run build")
  end

  it "serves index.html for browser paths when it exists" do
    dir = Rails.root.join("tmp/spa-test")
    FileUtils.mkdir_p(dir)
    File.write(dir.join("index.html"), "<html><body>Pip</body></html>")
    allow(Rails).to receive(:public_path).and_return(dir)
    get "/settings", headers: html
    expect(response).to have_http_status(:ok)
    expect(response.body).to include("Pip")
    expect(response.headers["Cache-Control"]).to eq("no-cache")
  end
end
