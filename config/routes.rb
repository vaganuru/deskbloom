Rails.application.routes.draw do
  get "up" => "rails/health#show", as: :rails_health_check

  namespace :api do
    namespace :v1 do
      resource :catalog, only: :show, controller: :catalog
      resource :profile, only: %i[create show update destroy]
      resource :habit, only: :update do
        resource :reminder, only: %i[create destroy]
      end
      resources :check_ins, only: %i[index create update]
      resource :report, only: :show
      resource :test_mode, only: [], controller: :test_mode do
        post :sample_history
        delete :today, action: :reset_today
      end
    end
  end

  get "*path", to: "spa#index", constraints: ->(req) { !req.xhr? && req.format.html? }
  root "spa#index"
end
