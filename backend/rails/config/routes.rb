Rails.application.routes.draw do
  get "/health", to: ->(_env) { [200, { "Content-Type" => "application/json" }, [{ service: "techswap-community", status: "ok" }.to_json]] }

  namespace :api do
    namespace :v1 do
      post "auth/signup", to: "auth#signup"
      post "auth/login", to: "auth#login"
      get  "auth/me", to: "auth#me"

      get   "users/:username", to: "users#show"
      patch "users/:username", to: "users#update"
      patch "users/:username/reputation", to: "users#update_reputation"

      resources :forum_threads, path: "forum/threads", only: %i[index create] do
        member { patch :upvote }
      end

      resources :hardware_requests, path: "requests", only: %i[index create update destroy]
    end
  end
end
